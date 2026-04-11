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

/* ── Get or create conversation for a student ───────────────────────── */
router.post("/conversations", async (req, res): Promise<void> => {
  const { staffId, studentId, content } = req.body;
  if (!staffId || !studentId) {
    res.status(400).json({ error: "staffId and studentId required" });
    return;
  }

  // Check if conversation already exists for this student (with this staff as participant)
  const existingParticipant = await db
    .select({ conversationId: conversationParticipantsTable.conversationId })
    .from(conversationParticipantsTable)
    .where(
      and(
        eq(conversationParticipantsTable.participantId, staffId),
        eq(conversationParticipantsTable.participantType, "staff"),
      ),
    );

  if (existingParticipant.length > 0) {
    const existingConvIds = existingParticipant.map((r) => r.conversationId);
    const existingConvs = await db
      .select()
      .from(conversationsTable)
      .where(
        and(
          inArray(conversationsTable.id, existingConvIds),
          eq(conversationsTable.studentId, studentId),
        ),
      );
    if (existingConvs.length > 0) {
      const conv = existingConvs[0];
      // Send initial message if content provided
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
      res.status(200).json({ id: conv.id, existing: true });
      return;
    }
  }

  // Create new conversation
  const [conv] = await db
    .insert(conversationsTable)
    .values({ studentId })
    .returning();

  // Add staff as participant
  await db.insert(conversationParticipantsTable).values({
    conversationId: conv.id,
    participantId: staffId,
    participantType: "staff",
  });

  // Add all parents of the student as participants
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

  // Send initial message if provided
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
