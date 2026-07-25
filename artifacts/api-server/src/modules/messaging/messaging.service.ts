import { db, messagesTable, announcementsTable, staffTable, parentsTable, studentsTable, studentParentsTable } from "@workspace/db";
import { eq, and, or, sql, inArray } from "drizzle-orm";
import { logger } from "../../lib/logger";

export interface ThreadDTO {
  recipientId: number;
  recipientType: string;
  recipientName: string;
  lastMessage: string;
  lastMessageAt: string;
  unreadCount: number;
  studentName: string | null;
}

export interface MessageDTO {
  id: number;
  senderId: number;
  senderType: string;
  senderName: string;
  recipientId: number;
  recipientType: string;
  content: string;
  sentAt: string;
  readAt: string | null;
}

export interface AnnouncementDTO {
  id: number;
  staffId: number;
  staffName: string;
  target: string;
  classroomId: number | null;
  content: string;
  sentAt: string;
}

export type SendMessageResult =
  | { ok: true; message: MessageDTO }
  | { ok: false; reason: "no_classroom" | "out_of_scope" };

async function getName(id: number, type: string): Promise<string> {
  if (type === "staff") {
    const [s] = await db.select().from(staffTable).where(eq(staffTable.id, id));
    return s ? `${s.firstName} ${s.lastName}` : "Unknown";
  } else {
    const [p] = await db.select().from(parentsTable).where(eq(parentsTable.id, id));
    return p ? `${p.firstName} ${p.lastName}` : "Unknown";
  }
}

// Elevated teachers may only message parents of students in their own classroom.
async function assertElevatedTeacherInScope(senderId: number, recipientId: number): Promise<"ok" | "no_classroom" | "out_of_scope"> {
  const [sender] = await db.select().from(staffTable).where(eq(staffTable.id, senderId));
  if (!sender || sender.role !== "elevated_teacher") return "ok";
  if (!sender.classroomId) return "no_classroom";

  const classroomStudents = await db.select({ id: studentsTable.id })
    .from(studentsTable)
    .where(eq(studentsTable.classroomId, sender.classroomId));
  const classroomStudentIds = classroomStudents.map((s) => s.id);

  let parentInScope = false;
  if (classroomStudentIds.length > 0) {
    const parentLinks = await db.select({ parentId: studentParentsTable.parentId })
      .from(studentParentsTable)
      .where(inArray(studentParentsTable.studentId, classroomStudentIds));
    parentInScope = parentLinks.some((l) => l.parentId === recipientId);
  }

  if (!parentInScope) {
    logger.warn({ senderId, recipientId }, "Elevated teacher attempted to message parent outside classroom scope");
    return "out_of_scope";
  }
  return "ok";
}

export async function listThreadsForUser(userId: number, userType: string): Promise<ThreadDTO[]> {
  const messages = await db.select().from(messagesTable).where(
    or(
      and(eq(messagesTable.senderId, userId), eq(messagesTable.senderType, userType)),
      and(eq(messagesTable.recipientId, userId), eq(messagesTable.recipientType, userType))
    )
  ).orderBy(sql`${messagesTable.sentAt} DESC`);

  // Group into threads by the other party
  const threadMap = new Map<string, typeof messages[0]>();
  for (const msg of messages) {
    let otherId: number;
    let otherType: string;
    if (msg.senderId === userId && msg.senderType === userType) {
      otherId = msg.recipientId;
      otherType = msg.recipientType;
    } else {
      otherId = msg.senderId;
      otherType = msg.senderType;
    }
    const key = `${otherType}:${otherId}`;
    if (!threadMap.has(key)) {
      threadMap.set(key, msg);
    }
  }

  return Promise.all(
    Array.from(threadMap.entries()).map(async ([key, lastMsg]) => {
      const [type, idStr] = key.split(":");
      const otherId = parseInt(idStr, 10);
      const recipientName = await getName(otherId, type);

      const unread = messages.filter((m) =>
        m.recipientId === userId && m.recipientType === userType &&
        m.senderId === otherId && m.senderType === type &&
        !m.readAt
      ).length;

      // Get student name if the other party is a parent
      let studentName: string | null = null;
      if (type === "parent") {
        const [sp] = await db.select({ student: studentsTable })
          .from(studentParentsTable)
          .innerJoin(studentsTable, eq(studentParentsTable.studentId, studentsTable.id))
          .where(eq(studentParentsTable.parentId, otherId))
          .limit(1);
        if (sp) studentName = `${sp.student.firstName} ${sp.student.lastName}`;
      }

      return {
        recipientId: otherId,
        recipientType: type,
        recipientName,
        lastMessage: lastMsg.content,
        lastMessageAt: lastMsg.sentAt.toISOString(),
        unreadCount: unread,
        studentName,
      };
    })
  );
}

export async function sendMessage(input: {
  senderId: number;
  senderType: "staff" | "parent";
  recipientId: number;
  recipientType: "staff" | "parent";
  content: string;
}): Promise<SendMessageResult> {
  if (input.senderType === "staff" && input.recipientType === "parent") {
    const scope = await assertElevatedTeacherInScope(input.senderId, input.recipientId);
    if (scope !== "ok") return { ok: false, reason: scope };
  }

  const [msg] = await db.insert(messagesTable).values({
    senderId: input.senderId,
    senderType: input.senderType,
    recipientId: input.recipientId,
    recipientType: input.recipientType,
    content: input.content,
  }).returning();

  const senderName = await getName(input.senderId, input.senderType);

  return {
    ok: true,
    message: {
      id: msg.id,
      senderId: msg.senderId,
      senderType: msg.senderType,
      senderName,
      recipientId: msg.recipientId,
      recipientType: msg.recipientType,
      content: msg.content,
      sentAt: msg.sentAt.toISOString(),
      readAt: msg.readAt?.toISOString() ?? null,
    },
  };
}

export async function getThreadMessages(
  userId: number,
  userType: string,
  recipientId: number,
  otherType: string,
): Promise<MessageDTO[]> {
  const messages = await db.select().from(messagesTable).where(
    or(
      and(eq(messagesTable.senderId, userId), eq(messagesTable.senderType, userType), eq(messagesTable.recipientId, recipientId), eq(messagesTable.recipientType, otherType)),
      and(eq(messagesTable.senderId, recipientId), eq(messagesTable.senderType, otherType), eq(messagesTable.recipientId, userId), eq(messagesTable.recipientType, userType))
    )
  ).orderBy(sql`${messagesTable.sentAt} ASC`);

  return Promise.all(messages.map(async (msg) => ({
    id: msg.id,
    senderId: msg.senderId,
    senderType: msg.senderType,
    senderName: await getName(msg.senderId, msg.senderType),
    recipientId: msg.recipientId,
    recipientType: msg.recipientType,
    content: msg.content,
    sentAt: msg.sentAt.toISOString(),
    readAt: msg.readAt?.toISOString() ?? null,
  })));
}

export async function createAnnouncement(input: {
  staffId: number;
  target: string;
  classroomId?: number | null;
  content: string;
}): Promise<AnnouncementDTO> {
  const [ann] = await db.insert(announcementsTable).values({
    staffId: input.staffId,
    target: input.target,
    classroomId: input.classroomId ?? null,
    content: input.content,
  }).returning();

  const [staff] = await db.select().from(staffTable).where(eq(staffTable.id, input.staffId));

  return {
    id: ann.id,
    staffId: ann.staffId,
    staffName: staff ? `${staff.firstName} ${staff.lastName}` : "Unknown",
    target: ann.target,
    classroomId: ann.classroomId ?? null,
    content: ann.content,
    sentAt: ann.sentAt.toISOString(),
  };
}

export async function listAnnouncements(): Promise<AnnouncementDTO[]> {
  const anns = await db.select({ ann: announcementsTable, staff: staffTable })
    .from(announcementsTable)
    .leftJoin(staffTable, eq(announcementsTable.staffId, staffTable.id))
    .orderBy(sql`${announcementsTable.sentAt} DESC`);

  return anns.map(({ ann, staff }) => ({
    id: ann.id,
    staffId: ann.staffId,
    staffName: staff ? `${staff.firstName} ${staff.lastName}` : "Unknown",
    target: ann.target,
    classroomId: ann.classroomId ?? null,
    content: ann.content,
    sentAt: ann.sentAt.toISOString(),
  }));
}
