import {
  db,
  conversationsTable,
  conversationParticipantsTable,
  conversationMessagesTable,
  studentsTable,
  parentsTable,
  staffTable,
} from "@workspace/db";
import { eq, and, inArray, sql, desc } from "drizzle-orm";

export interface ThreadParticipantDTO {
  id: number;
  type: string;
  name: string;
  role: string | null;
}

export interface ConversationSummaryDTO {
  id: number;
  studentId: number | null;
  studentName: string | null;
  staffGroup: string;
  lastMessage: string | null;
  lastMessageAt: string;
  unreadCount: number;
  participants: ThreadParticipantDTO[];
  createdAt: string;
}

export interface ConversationMessageDTO {
  id: number;
  conversationId: number;
  senderId: number;
  senderType: string;
  senderName: string;
  content: string;
  sentAt: string;
}

export type PostConversationMessageResult =
  | { ok: true; message: ConversationMessageDTO }
  | { ok: false; status: 403; error: string };

// Thread creation/lookup lives in its own file — createOrFindConversation is a
// dispatcher over several independent creation strategies, distinct from the
// list/read/post concerns in this file.
export { createOrFindConversation } from "./conversations.threads.service";
export type { CreateConversationResult } from "./conversations.threads.service";

async function getSenderName(id: number, type: string): Promise<string> {
  if (type === "staff") {
    const [s] = await db.select().from(staffTable).where(eq(staffTable.id, id));
    return s ? `${s.firstName} ${s.lastName}` : "Unknown";
  }
  const [p] = await db.select().from(parentsTable).where(eq(parentsTable.id, id));
  return p ? `${p.firstName} ${p.lastName}` : "Unknown";
}

export async function listConversationsForUser(userId: number, userType: string): Promise<ConversationSummaryDTO[]> {
  const participantRows = await db
    .select({ conversationId: conversationParticipantsTable.conversationId, lastReadAt: conversationParticipantsTable.lastReadAt })
    .from(conversationParticipantsTable)
    .where(
      and(
        eq(conversationParticipantsTable.participantId, userId),
        eq(conversationParticipantsTable.participantType, userType),
      ),
    );

  if (participantRows.length === 0) return [];

  const convIds = participantRows.map((r) => r.conversationId);
  const lastReadMap = new Map(participantRows.map((r) => [r.conversationId, r.lastReadAt]));

  const conversations = await db
    .select()
    .from(conversationsTable)
    .where(inArray(conversationsTable.id, convIds))
    .orderBy(desc(conversationsTable.lastMessageAt));

  return Promise.all(
    conversations.map(async (conv) => {
      const student = conv.studentId
        ? (await db.select().from(studentsTable).where(eq(studentsTable.id, conv.studentId)))[0] ?? null
        : null;

      const [lastMsg] = await db
        .select()
        .from(conversationMessagesTable)
        .where(eq(conversationMessagesTable.conversationId, conv.id))
        .orderBy(desc(conversationMessagesTable.sentAt))
        .limit(1);

      const lastRead = lastReadMap.get(conv.id);
      const notFromUser = sql`NOT (${conversationMessagesTable.senderId} = ${userId} AND ${conversationMessagesTable.senderType} = ${userType})`;
      const unread = await db
        .select({ count: sql<number>`count(*)` })
        .from(conversationMessagesTable)
        .where(
          lastRead
            ? and(eq(conversationMessagesTable.conversationId, conv.id), sql`${conversationMessagesTable.sentAt} > ${lastRead}`, notFromUser)
            : and(eq(conversationMessagesTable.conversationId, conv.id), notFromUser),
        );
      const unreadCount = Number(unread[0]?.count ?? 0);

      const participantList = await db
        .select()
        .from(conversationParticipantsTable)
        .where(eq(conversationParticipantsTable.conversationId, conv.id));

      const participants = await Promise.all(
        participantList.map(async (p): Promise<ThreadParticipantDTO> => {
          if (p.participantType === "staff") {
            const [s] = await db.select().from(staffTable).where(eq(staffTable.id, p.participantId));
            return { id: p.participantId, type: p.participantType, name: s ? `${s.firstName} ${s.lastName}` : "Unknown", role: s?.role ?? null };
          }
          const [par] = await db.select().from(parentsTable).where(eq(parentsTable.id, p.participantId));
          return { id: p.participantId, type: p.participantType, name: par ? `${par.firstName} ${par.lastName}` : "Unknown", role: null };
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
}

export async function getConversationMessages(conversationId: number): Promise<ConversationMessageDTO[]> {
  const msgs = await db
    .select()
    .from(conversationMessagesTable)
    .where(eq(conversationMessagesTable.conversationId, conversationId))
    .orderBy(conversationMessagesTable.sentAt);

  return Promise.all(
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
}

export async function postConversationMessage(
  conversationId: number,
  senderId: number,
  senderType: "staff" | "parent",
  content: string,
): Promise<PostConversationMessageResult> {
  const [participant] = await db
    .select()
    .from(conversationParticipantsTable)
    .where(
      and(
        eq(conversationParticipantsTable.conversationId, conversationId),
        eq(conversationParticipantsTable.participantId, senderId),
        eq(conversationParticipantsTable.participantType, senderType),
      ),
    );

  if (!participant) {
    return { ok: false, status: 403, error: "Not a participant in this conversation" };
  }

  const [msg] = await db
    .insert(conversationMessagesTable)
    .values({ conversationId, senderId, senderType, content })
    .returning();

  await db.update(conversationsTable).set({ lastMessageAt: new Date() }).where(eq(conversationsTable.id, conversationId));

  const senderName = await getSenderName(senderId, senderType);

  return {
    ok: true,
    message: {
      id: msg.id,
      conversationId: msg.conversationId,
      senderId: msg.senderId,
      senderType: msg.senderType,
      senderName,
      content: msg.content,
      sentAt: msg.sentAt.toISOString(),
    },
  };
}

export async function markConversationRead(conversationId: number, userId: number, userType: string): Promise<void> {
  await db
    .update(conversationParticipantsTable)
    .set({ lastReadAt: new Date() })
    .where(
      and(
        eq(conversationParticipantsTable.conversationId, conversationId),
        eq(conversationParticipantsTable.participantId, userId),
        eq(conversationParticipantsTable.participantType, userType),
      ),
    );
}
