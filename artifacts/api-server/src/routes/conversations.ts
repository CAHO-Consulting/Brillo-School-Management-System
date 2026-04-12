import { Router, type IRouter } from "express";
import {
  db,
  conversationsTable,
  conversationParticipantsTable,
  conversationMessagesTable,
  studentsTable,
  studentParentsTable,
  parentsTable,
  staffTable,
} from "@workspace/db";
import { eq, and, inArray, isNull, sql, desc } from "drizzle-orm";
import { logger } from "../lib/logger";

const router: IRouter = Router();

async function getSenderName(id: number, type: string): Promise<string> {
  if (type === "staff") {
    const [s] = await db.select().from(staffTable).where(eq(staffTable.id, id));
    return s ? `${s.firstName} ${s.lastName}` : "Unknown";
  }
  const [p] = await db.select().from(parentsTable).where(eq(parentsTable.id, id));
  return p ? `${p.firstName} ${p.lastName}` : "Unknown";
}

/* ── List conversations for a user ─────────────────────────────────── */
router.get("/conversations", async (req, res): Promise<void> => {
  const userId = parseInt(req.query.userId as string, 10);
  const userType = req.query.userType as string;
  if (isNaN(userId) || !userType) {
    res.status(400).json({ error: "userId and userType required" });
    return;
  }

  const participantRows = await db
    .select({ conversationId: conversationParticipantsTable.conversationId, lastReadAt: conversationParticipantsTable.lastReadAt })
    .from(conversationParticipantsTable)
    .where(
      and(
        eq(conversationParticipantsTable.participantId, userId),
        eq(conversationParticipantsTable.participantType, userType),
      ),
    );

  if (participantRows.length === 0) {
    res.json([]);
    return;
  }

  const convIds = participantRows.map((r) => r.conversationId);
  const lastReadMap = new Map(participantRows.map((r) => [r.conversationId, r.lastReadAt]));

  const conversations = await db
    .select()
    .from(conversationsTable)
    .where(inArray(conversationsTable.id, convIds))
    .orderBy(desc(conversationsTable.lastMessageAt));

  const result = await Promise.all(
    conversations.map(async (conv) => {
      // Student info (null for staff-to-staff threads)
      const student = conv.studentId
        ? (await db.select().from(studentsTable).where(eq(studentsTable.id, conv.studentId)))[0] ?? null
        : null;

      // Last message
      const [lastMsg] = await db
        .select()
        .from(conversationMessagesTable)
        .where(eq(conversationMessagesTable.conversationId, conv.id))
        .orderBy(desc(conversationMessagesTable.sentAt))
        .limit(1);

      // Unread count
      const lastRead = lastReadMap.get(conv.id);
      let unreadCount = 0;
      if (lastRead) {
        const unread = await db
          .select({ count: sql<number>`count(*)` })
          .from(conversationMessagesTable)
          .where(
            and(
              eq(conversationMessagesTable.conversationId, conv.id),
              sql`${conversationMessagesTable.sentAt} > ${lastRead}`,
              sql`NOT (${conversationMessagesTable.senderId} = ${userId} AND ${conversationMessagesTable.senderType} = ${userType})`,
            ),
          );
        unreadCount = Number(unread[0]?.count ?? 0);
      } else {
        const unread = await db
          .select({ count: sql<number>`count(*)` })
          .from(conversationMessagesTable)
          .where(
            and(
              eq(conversationMessagesTable.conversationId, conv.id),
              sql`NOT (${conversationMessagesTable.senderId} = ${userId} AND ${conversationMessagesTable.senderType} = ${userType})`,
            ),
          );
        unreadCount = Number(unread[0]?.count ?? 0);
      }

      // All participants (with role for staff)
      const participantList = await db
        .select()
        .from(conversationParticipantsTable)
        .where(eq(conversationParticipantsTable.conversationId, conv.id));

      const participants = await Promise.all(
        participantList.map(async (p) => {
          if (p.participantType === "staff") {
            const [s] = await db.select().from(staffTable).where(eq(staffTable.id, p.participantId));
            return {
              id: p.participantId,
              type: p.participantType,
              name: s ? `${s.firstName} ${s.lastName}` : "Unknown",
              role: s?.role ?? null,
            };
          }
          const [par] = await db.select().from(parentsTable).where(eq(parentsTable.id, p.participantId));
          return {
            id: p.participantId,
            type: p.participantType,
            name: par ? `${par.firstName} ${par.lastName}` : "Unknown",
            role: null,
          };
        }),
      );

      return {
        id: conv.id,
        studentId: conv.studentId ?? null,
        studentName: student ? `${student.firstName} ${student.lastName}` : null,
        staffGroup: conv.staffGroup,
        lastMessage: lastMsg?.content ?? null,
        lastMessageAt: lastMsg?.sentAt?.toISOString() ?? conv.createdAt.toISOString(),
        unreadCount,
        participants,
        createdAt: conv.createdAt.toISOString(),
      };
    }),
  );

  res.json(result);
});

/* ── Derive staff group from role ───────────────────────────────────── */
const ADMIN_ROLES = new Set(["administrator", "super_admin"]);

function staffGroupForRole(role: string): "admin" | "teacher" {
  return ADMIN_ROLES.has(role) ? "admin" : "teacher";
}

/* ── POST /conversations — create or find a conversation ────────────── */
router.post("/conversations", async (req, res): Promise<void> => {
  const { staffId, parentId, studentId, targetStaffId, adminGroup, content } = req.body;

  // ── 1. Staff → Admin group (no student) ─────────────────────────────
  if (staffId && adminGroup && !studentId) {
    const myConvRows = await db
      .select({ convId: conversationParticipantsTable.conversationId })
      .from(conversationParticipantsTable)
      .innerJoin(conversationsTable, eq(conversationsTable.id, conversationParticipantsTable.conversationId))
      .where(
        and(
          eq(conversationParticipantsTable.participantId, staffId),
          eq(conversationParticipantsTable.participantType, "staff"),
          eq(conversationsTable.staffGroup, "staff_admin"),
          isNull(conversationsTable.studentId),
        ),
      );

    if (myConvRows.length > 0) {
      const convId = myConvRows[0].convId;
      if (content) {
        await db.insert(conversationMessagesTable).values({ conversationId: convId, senderId: staffId, senderType: "staff", content });
        await db.update(conversationsTable).set({ lastMessageAt: new Date() }).where(eq(conversationsTable.id, convId));
      }
      res.status(200).json({ id: convId, existing: true });
      return;
    }

    // Create new staff→admin thread
    const [conv] = await db.insert(conversationsTable).values({ studentId: null, staffGroup: "staff_admin" }).returning();

    // Add initiating staff member
    await db.insert(conversationParticipantsTable).values({ conversationId: conv.id, participantId: staffId, participantType: "staff" });

    // Add ALL administrator + super_admin staff
    const adminStaff = await db.select().from(staffTable).where(inArray(staffTable.role, ["administrator", "super_admin"]));
    if (adminStaff.length > 0) {
      await db.insert(conversationParticipantsTable).values(
        adminStaff.map((s) => ({ conversationId: conv.id, participantId: s.id, participantType: "staff" as const })),
      );
    }

    if (content) {
      await db.insert(conversationMessagesTable).values({ conversationId: conv.id, senderId: staffId, senderType: "staff", content });
      await db.update(conversationsTable).set({ lastMessageAt: new Date() }).where(eq(conversationsTable.id, conv.id));
    }

    logger.info({ convId: conv.id, staffId }, "Staff→Admin group conversation created");
    res.status(201).json({ id: conv.id, existing: false });
    return;
  }

  // ── 2. Staff → Staff (role-aware routing) ───────────────────────────
  if (staffId && targetStaffId && !studentId) {
    // Look up both staff members' roles to decide thread type
    const [initiatorRow] = await db.select().from(staffTable).where(eq(staffTable.id, staffId));
    const [targetRow] = await db.select().from(staffTable).where(eq(staffTable.id, targetStaffId));

    if (!initiatorRow || !targetRow) {
      res.status(404).json({ error: "Staff not found" });
      return;
    }

    const initiatorIsAdmin = ADMIN_ROLES.has(initiatorRow.role);
    const targetIsAdmin = ADMIN_ROLES.has(targetRow.role);

    // ── 2a. Admin → Teacher/Lead Teacher: staff_admin group thread ───────
    // Reuses the teacher's existing staff_admin thread if one exists
    if (initiatorIsAdmin && !targetIsAdmin) {
      const targetConvRows = await db
        .select({ convId: conversationParticipantsTable.conversationId })
        .from(conversationParticipantsTable)
        .innerJoin(conversationsTable, eq(conversationsTable.id, conversationParticipantsTable.conversationId))
        .where(
          and(
            eq(conversationParticipantsTable.participantId, targetStaffId),
            eq(conversationParticipantsTable.participantType, "staff"),
            eq(conversationsTable.staffGroup, "staff_admin"),
            isNull(conversationsTable.studentId),
          ),
        );

      if (targetConvRows.length > 0) {
        const convId = targetConvRows[0].convId;
        if (content) {
          await db.insert(conversationMessagesTable).values({ conversationId: convId, senderId: staffId, senderType: "staff", content });
          await db.update(conversationsTable).set({ lastMessageAt: new Date() }).where(eq(conversationsTable.id, convId));
        }
        res.status(200).json({ id: convId, existing: true });
        return;
      }

      // Create new staff_admin thread: target teacher + ALL admins
      const [conv] = await db.insert(conversationsTable).values({ studentId: null, staffGroup: "staff_admin" }).returning();
      await db.insert(conversationParticipantsTable).values({ conversationId: conv.id, participantId: targetStaffId, participantType: "staff" });

      const adminStaff = await db.select().from(staffTable).where(inArray(staffTable.role, ["administrator", "super_admin"]));
      if (adminStaff.length > 0) {
        await db.insert(conversationParticipantsTable).values(
          adminStaff.map((s) => ({ conversationId: conv.id, participantId: s.id, participantType: "staff" as const })),
        );
      }

      if (content) {
        await db.insert(conversationMessagesTable).values({ conversationId: conv.id, senderId: staffId, senderType: "staff", content });
        await db.update(conversationsTable).set({ lastMessageAt: new Date() }).where(eq(conversationsTable.id, conv.id));
      }

      logger.info({ convId: conv.id, staffId, targetStaffId }, "Admin→Teacher group conversation created");
      res.status(201).json({ id: conv.id, existing: false });
      return;
    }

    // ── 2b. All other staff-to-staff cases: staff_direct 1-to-1 ─────────
    //   • Teacher → Lead Teacher
    //   • Admin ↔ Admin / Super Admin
    const myConvIds = await db
      .select({ convId: conversationParticipantsTable.conversationId })
      .from(conversationParticipantsTable)
      .innerJoin(conversationsTable, eq(conversationsTable.id, conversationParticipantsTable.conversationId))
      .where(
        and(
          eq(conversationParticipantsTable.participantId, staffId),
          eq(conversationParticipantsTable.participantType, "staff"),
          eq(conversationsTable.staffGroup, "staff_direct"),
          isNull(conversationsTable.studentId),
        ),
      );

    let existingConvId: number | undefined;
    if (myConvIds.length > 0) {
      const ids = myConvIds.map((r) => r.convId);
      const [match] = await db
        .select({ convId: conversationParticipantsTable.conversationId })
        .from(conversationParticipantsTable)
        .where(
          and(
            inArray(conversationParticipantsTable.conversationId, ids),
            eq(conversationParticipantsTable.participantId, targetStaffId),
            eq(conversationParticipantsTable.participantType, "staff"),
          ),
        )
        .limit(1);
      existingConvId = match?.convId;
    }

    if (existingConvId) {
      if (content) {
        await db.insert(conversationMessagesTable).values({ conversationId: existingConvId, senderId: staffId, senderType: "staff", content });
        await db.update(conversationsTable).set({ lastMessageAt: new Date() }).where(eq(conversationsTable.id, existingConvId));
      }
      res.status(200).json({ id: existingConvId, existing: true });
      return;
    }

    // Create new 1-to-1 thread
    const [conv] = await db.insert(conversationsTable).values({ studentId: null, staffGroup: "staff_direct" }).returning();
    await db.insert(conversationParticipantsTable).values([
      { conversationId: conv.id, participantId: staffId, participantType: "staff" },
      { conversationId: conv.id, participantId: targetStaffId, participantType: "staff" },
    ]);

    if (content) {
      await db.insert(conversationMessagesTable).values({ conversationId: conv.id, senderId: staffId, senderType: "staff", content });
      await db.update(conversationsTable).set({ lastMessageAt: new Date() }).where(eq(conversationsTable.id, conv.id));
    }

    logger.info({ convId: conv.id, staffId, targetStaffId }, "Staff direct conversation created");
    res.status(201).json({ id: conv.id, existing: false });
    return;
  }

  // ── 3. Parent-initiated path: always admin group, tied to a student ──
  if (parentId && !staffId && studentId) {
    const staffGroup = "admin";

    const [existingConv] = await db
      .select()
      .from(conversationsTable)
      .where(and(eq(conversationsTable.studentId, studentId), eq(conversationsTable.staffGroup, staffGroup)))
      .orderBy(conversationsTable.id)
      .limit(1);

    if (existingConv) {
      const [already] = await db
        .select()
        .from(conversationParticipantsTable)
        .where(
          and(
            eq(conversationParticipantsTable.conversationId, existingConv.id),
            eq(conversationParticipantsTable.participantId, parentId),
            eq(conversationParticipantsTable.participantType, "parent"),
          ),
        );
      if (!already) {
        await db.insert(conversationParticipantsTable).values({ conversationId: existingConv.id, participantId: parentId, participantType: "parent" });
      }
      if (content) {
        await db.insert(conversationMessagesTable).values({ conversationId: existingConv.id, senderId: parentId, senderType: "parent", content });
        await db.update(conversationsTable).set({ lastMessageAt: new Date() }).where(eq(conversationsTable.id, existingConv.id));
      }
      res.status(200).json({ id: existingConv.id, existing: true });
      return;
    }

    const [conv] = await db.insert(conversationsTable).values({ studentId, staffGroup }).returning();

    const adminStaff = await db.select().from(staffTable).where(inArray(staffTable.role, ["administrator", "super_admin"]));
    if (adminStaff.length > 0) {
      await db.insert(conversationParticipantsTable).values(
        adminStaff.map((s) => ({ conversationId: conv.id, participantId: s.id, participantType: "staff" as const })),
      );
    }

    const parentLinks = await db
      .select({ parentId: studentParentsTable.parentId })
      .from(studentParentsTable)
      .where(eq(studentParentsTable.studentId, studentId));

    if (parentLinks.length > 0) {
      await db.insert(conversationParticipantsTable).values(
        parentLinks.map((l) => ({ conversationId: conv.id, participantId: l.parentId, participantType: "parent" as const })),
      );
    }

    if (content) {
      await db.insert(conversationMessagesTable).values({ conversationId: conv.id, senderId: parentId, senderType: "parent", content });
      await db.update(conversationsTable).set({ lastMessageAt: new Date() }).where(eq(conversationsTable.id, conv.id));
    }

    logger.info({ convId: conv.id, studentId, parentId }, "Admin group conversation created by parent");
    res.status(201).json({ id: conv.id, existing: false });
    return;
  }

  // ── 4. Staff-initiated student thread (teacher ↔ parents) ───────────
  if (!staffId) {
    res.status(400).json({ error: "staffId, parentId, or targetStaffId required" });
    return;
  }
  if (!studentId) {
    res.status(400).json({ error: "studentId required for student thread" });
    return;
  }

  const [staffRow] = await db.select().from(staffTable).where(eq(staffTable.id, staffId));
  if (!staffRow) {
    res.status(404).json({ error: "Staff not found" });
    return;
  }
  const staffGroup = staffGroupForRole(staffRow.role);

  const [existingConv] = await db
    .select()
    .from(conversationsTable)
    .where(and(eq(conversationsTable.studentId, studentId), eq(conversationsTable.staffGroup, staffGroup)))
    .orderBy(conversationsTable.id)
    .limit(1);

  if (existingConv) {
    const [alreadyIn] = await db
      .select()
      .from(conversationParticipantsTable)
      .where(
        and(
          eq(conversationParticipantsTable.conversationId, existingConv.id),
          eq(conversationParticipantsTable.participantId, staffId),
          eq(conversationParticipantsTable.participantType, "staff"),
        ),
      );

    if (!alreadyIn) {
      await db.insert(conversationParticipantsTable).values({ conversationId: existingConv.id, participantId: staffId, participantType: "staff" });
    }

    if (content) {
      await db.insert(conversationMessagesTable).values({ conversationId: existingConv.id, senderId: staffId, senderType: "staff", content });
      await db.update(conversationsTable).set({ lastMessageAt: new Date() }).where(eq(conversationsTable.id, existingConv.id));
    }

    res.status(200).json({ id: existingConv.id, existing: true });
    return;
  }

  const [conv] = await db.insert(conversationsTable).values({ studentId, staffGroup }).returning();

  await db.insert(conversationParticipantsTable).values({ conversationId: conv.id, participantId: staffId, participantType: "staff" });

  const parentLinks = await db
    .select({ parentId: studentParentsTable.parentId })
    .from(studentParentsTable)
    .where(eq(studentParentsTable.studentId, studentId));

  if (parentLinks.length > 0) {
    await db.insert(conversationParticipantsTable).values(
      parentLinks.map((l) => ({ conversationId: conv.id, participantId: l.parentId, participantType: "parent" as const })),
    );
  }

  if (content) {
    await db.insert(conversationMessagesTable).values({ conversationId: conv.id, senderId: staffId, senderType: "staff", content });
    await db.update(conversationsTable).set({ lastMessageAt: new Date() }).where(eq(conversationsTable.id, conv.id));
  }

  logger.info({ convId: conv.id, studentId, staffId }, "Student conversation created");
  res.status(201).json({ id: conv.id, existing: false });
});

/* ── Get messages in a conversation ─────────────────────────────────── */
router.get("/conversations/:id/messages", async (req, res): Promise<void> => {
  const convId = parseInt(req.params.id, 10);
  if (isNaN(convId)) { res.status(400).json({ error: "Invalid id" }); return; }

  const msgs = await db
    .select()
    .from(conversationMessagesTable)
    .where(eq(conversationMessagesTable.conversationId, convId))
    .orderBy(conversationMessagesTable.sentAt);

  const result = await Promise.all(
    msgs.map(async (m) => ({
      id: m.id,
      conversationId: m.conversationId,
      senderId: m.senderId,
      senderType: m.senderType,
      senderName: await getSenderName(m.senderId, m.senderType),
      content: m.content,
      sentAt: m.sentAt.toISOString(),
    })),
  );

  res.json(result);
});

/* ── Send message in a conversation ─────────────────────────────────── */
router.post("/conversations/:id/messages", async (req, res): Promise<void> => {
  const convId = parseInt(req.params.id, 10);
  if (isNaN(convId)) { res.status(400).json({ error: "Invalid id" }); return; }

  const { senderId, senderType, content } = req.body;
  if (!senderId || !senderType || !content) {
    res.status(400).json({ error: "senderId, senderType, content required" });
    return;
  }

  const [participant] = await db
    .select()
    .from(conversationParticipantsTable)
    .where(
      and(
        eq(conversationParticipantsTable.conversationId, convId),
        eq(conversationParticipantsTable.participantId, senderId),
        eq(conversationParticipantsTable.participantType, senderType),
      ),
    );

  if (!participant) {
    res.status(403).json({ error: "Not a participant in this conversation" });
    return;
  }

  const [msg] = await db
    .insert(conversationMessagesTable)
    .values({ conversationId: convId, senderId, senderType, content })
    .returning();

  await db.update(conversationsTable).set({ lastMessageAt: new Date() }).where(eq(conversationsTable.id, convId));

  const senderName = await getSenderName(senderId, senderType);

  res.status(201).json({
    id: msg.id,
    conversationId: msg.conversationId,
    senderId: msg.senderId,
    senderType: msg.senderType,
    senderName,
    content: msg.content,
    sentAt: msg.sentAt.toISOString(),
  });
});

/* ── Mark conversation as read ──────────────────────────────────────── */
router.patch("/conversations/:id/read", async (req, res): Promise<void> => {
  const convId = parseInt(req.params.id, 10);
  if (isNaN(convId)) { res.status(400).json({ error: "Invalid id" }); return; }

  const userId = parseInt(req.query.userId as string, 10);
  const userType = req.query.userType as string;
  if (isNaN(userId) || !userType) {
    res.status(400).json({ error: "userId and userType required" });
    return;
  }

  await db
    .update(conversationParticipantsTable)
    .set({ lastReadAt: new Date() })
    .where(
      and(
        eq(conversationParticipantsTable.conversationId, convId),
        eq(conversationParticipantsTable.participantId, userId),
        eq(conversationParticipantsTable.participantType, userType),
      ),
    );

  res.json({ ok: true });
});

export default router;
