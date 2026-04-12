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
import { eq, and, inArray, sql, desc } from "drizzle-orm";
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

  // Find conversations where this user is a participant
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
      // Student info
      const [student] = await db
        .select()
        .from(studentsTable)
        .where(eq(studentsTable.id, conv.studentId));

      // Last message
      const [lastMsg] = await db
        .select()
        .from(conversationMessagesTable)
        .where(eq(conversationMessagesTable.conversationId, conv.id))
        .orderBy(desc(conversationMessagesTable.sentAt))
        .limit(1);

      // Unread count: messages after lastReadAt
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
              // don't count own messages
              sql`NOT (${conversationMessagesTable.senderId} = ${userId} AND ${conversationMessagesTable.senderType} = ${userType})`,
            ),
          );
        unreadCount = Number(unread[0]?.count ?? 0);
      } else {
        // Never read — count all messages not from this user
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

      // All participants
      const participantList = await db
        .select()
        .from(conversationParticipantsTable)
        .where(eq(conversationParticipantsTable.conversationId, conv.id));

      const participants = await Promise.all(
        participantList.map(async (p) => ({
          id: p.participantId,
          type: p.participantType,
          name: await getSenderName(p.participantId, p.participantType),
        })),
      );

      return {
        id: conv.id,
        studentId: conv.studentId,
        studentName: student ? `${student.firstName} ${student.lastName}` : "Unknown",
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

/* ── Get or create conversation for a student (one per student per staff group) */
router.post("/conversations", async (req, res): Promise<void> => {
  const { staffId, parentId, studentId, content } = req.body;
  if (!studentId) {
    res.status(400).json({ error: "studentId required" });
    return;
  }

  // ── Parent-initiated path: always targets the admin group ──────────────
  if (parentId && !staffId) {
    const staffGroup = "admin";

    const [existingConv] = await db
      .select()
      .from(conversationsTable)
      .where(and(eq(conversationsTable.studentId, studentId), eq(conversationsTable.staffGroup, staffGroup)))
      .orderBy(conversationsTable.id)
      .limit(1);

    if (existingConv) {
      // Ensure this parent is a participant (idempotent)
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
        await db.insert(conversationParticipantsTable).values({
          conversationId: existingConv.id,
          participantId: parentId,
          participantType: "parent",
        });
      }
      if (content) {
        await db.insert(conversationMessagesTable).values({
          conversationId: existingConv.id,
          senderId: parentId,
          senderType: "parent",
          content,
        });
        await db.update(conversationsTable).set({ lastMessageAt: new Date() }).where(eq(conversationsTable.id, existingConv.id));
      }
      res.status(200).json({ id: existingConv.id, existing: true });
      return;
    }

    // Create new admin-group conversation
    const [conv] = await db.insert(conversationsTable).values({ studentId, staffGroup }).returning();

    // Auto-add ALL admin + super_admin staff
    const adminStaff = await db
      .select()
      .from(staffTable)
      .where(inArray(staffTable.role, ["administrator", "super_admin"]));

    if (adminStaff.length > 0) {
      await db.insert(conversationParticipantsTable).values(
        adminStaff.map((s) => ({ conversationId: conv.id, participantId: s.id, participantType: "staff" as const })),
      );
    }

    // Add ALL parents of the student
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
      await db.insert(conversationMessagesTable).values({
        conversationId: conv.id,
        senderId: parentId,
        senderType: "parent",
        content,
      });
      await db.update(conversationsTable).set({ lastMessageAt: new Date() }).where(eq(conversationsTable.id, conv.id));
    }

    logger.info({ convId: conv.id, studentId, parentId }, "Admin group conversation created by parent");
    res.status(201).json({ id: conv.id, existing: false });
    return;
  }

  // ── Staff-initiated path ───────────────────────────────────────────────
  if (!staffId) {
    res.status(400).json({ error: "staffId or parentId required" });
    return;
  }

  // Determine which group (teacher | admin) this staff member belongs to
  const [staffRow] = await db.select().from(staffTable).where(eq(staffTable.id, staffId));
  if (!staffRow) {
    res.status(404).json({ error: "Staff not found" });
    return;
  }
  const staffGroup = staffGroupForRole(staffRow.role);

  // Find existing conversation for this student + group
  const [existingConv] = await db
    .select()
    .from(conversationsTable)
    .where(
      and(
        eq(conversationsTable.studentId, studentId),
        eq(conversationsTable.staffGroup, staffGroup),
      ),
    )
    .orderBy(conversationsTable.id)
    .limit(1);

  if (existingConv) {
    // Ensure this staff member is a participant (idempotent join)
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
      await db.insert(conversationParticipantsTable).values({
        conversationId: existingConv.id,
        participantId: staffId,
        participantType: "staff",
      });
    }

    if (content) {
      await db.insert(conversationMessagesTable).values({
        conversationId: existingConv.id,
        senderId: staffId,
        senderType: "staff",
        content,
      });
      await db
        .update(conversationsTable)
        .set({ lastMessageAt: new Date() })
        .where(eq(conversationsTable.id, existingConv.id));
    }

    res.status(200).json({ id: existingConv.id, existing: true });
    return;
  }

  // No conversation exists yet — create one for this student + staffGroup
  const [conv] = await db
    .insert(conversationsTable)
    .values({ studentId, staffGroup })
    .returning();

  // Add the initiating staff member
  await db.insert(conversationParticipantsTable).values({
    conversationId: conv.id,
    participantId: staffId,
    participantType: "staff",
  });

  // Add ALL parents of the student
  const parentLinks = await db
    .select({ parentId: studentParentsTable.parentId })
    .from(studentParentsTable)
    .where(eq(studentParentsTable.studentId, studentId));

  if (parentLinks.length > 0) {
    await db.insert(conversationParticipantsTable).values(
      parentLinks.map((l) => ({
        conversationId: conv.id,
        participantId: l.parentId,
        participantType: "parent" as const,
      })),
    );
  }

  if (content) {
    await db.insert(conversationMessagesTable).values({
      conversationId: conv.id,
      senderId: staffId,
      senderType: "staff",
      content,
    });
    await db
      .update(conversationsTable)
      .set({ lastMessageAt: new Date() })
      .where(eq(conversationsTable.id, conv.id));
  }

  logger.info({ convId: conv.id, studentId, staffId }, "Conversation created");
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

  // Validate sender is a participant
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

  await db
    .update(conversationsTable)
    .set({ lastMessageAt: new Date() })
    .where(eq(conversationsTable.id, convId));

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
