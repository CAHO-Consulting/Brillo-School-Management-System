import { Router, type IRouter } from "express";
import { db, messagesTable, announcementsTable, staffTable, parentsTable, studentsTable, studentParentsTable, classroomsTable } from "@workspace/db";
import { eq, and, or, sql, inArray } from "drizzle-orm";
import { SendMessageBody, SendAnnouncementBody } from "@workspace/api-zod";
import { logger } from "../lib/logger";

const router: IRouter = Router();

async function getName(id: number, type: string): Promise<string> {
  if (type === "staff") {
    const [s] = await db.select().from(staffTable).where(eq(staffTable.id, id));
    return s ? `${s.firstName} ${s.lastName}` : "Unknown";
  } else {
    const [p] = await db.select().from(parentsTable).where(eq(parentsTable.id, id));
    return p ? `${p.firstName} ${p.lastName}` : "Unknown";
  }
}

router.get("/messages/:userId", async (req, res): Promise<void> => {
  const userId = parseInt(Array.isArray(req.params.userId) ? req.params.userId[0] : req.params.userId, 10);
  if (isNaN(userId)) { res.status(400).json({ error: "Invalid userId" }); return; }

  const userType = req.query.userType as string;
  if (!userType) { res.status(400).json({ error: "userType required" }); return; }

  // Get all messages involving this user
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

  const threads = await Promise.all(
    Array.from(threadMap.entries()).map(async ([key, lastMsg]) => {
      const [type, idStr] = key.split(":");
      const otherId = parseInt(idStr, 10);
      const recipientName = await getName(otherId, type);

      // Count unread
      const unread = messages.filter(m =>
        m.recipientId === userId && m.recipientType === userType &&
        m.senderId === otherId && m.senderType === type &&
        !m.readAt
      ).length;

      // Get student name if the other party is a parent
      let studentName: string | null = null;
      if (type === "parent") {
        const [sp] = await db.select({
          student: studentsTable,
        }).from(studentParentsTable)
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

  res.json(threads);
});

router.post("/messages", async (req, res): Promise<void> => {
  const parsed = SendMessageBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  if (parsed.data.senderType === "staff" && parsed.data.recipientType === "parent") {
    const [sender] = await db.select().from(staffTable).where(eq(staffTable.id, parsed.data.senderId));
    if (sender && sender.role === "elevated_teacher") {
      if (!sender.classroomId) {
        res.status(403).json({ error: "Elevated teacher has no classroom assignment" });
        return;
      }
      const classroomStudents = await db.select({ id: studentsTable.id })
        .from(studentsTable)
        .where(eq(studentsTable.classroomId, sender.classroomId));
      const classroomStudentIds = classroomStudents.map(s => s.id);

      let parentInScope = false;
      if (classroomStudentIds.length > 0) {
        const parentLinks = await db.select({ parentId: studentParentsTable.parentId })
          .from(studentParentsTable)
          .where(inArray(studentParentsTable.studentId, classroomStudentIds));
        parentInScope = parentLinks.some(l => l.parentId === parsed.data.recipientId);
      }

      if (!parentInScope) {
        logger.warn({ senderId: parsed.data.senderId, recipientId: parsed.data.recipientId }, "Elevated teacher attempted to message parent outside classroom scope");
        res.status(403).json({ error: "You can only message parents of students in your classroom" });
        return;
      }
    }
  }

  const [msg] = await db.insert(messagesTable).values({
    senderId: parsed.data.senderId,
    senderType: parsed.data.senderType,
    recipientId: parsed.data.recipientId,
    recipientType: parsed.data.recipientType,
    content: parsed.data.content,
  }).returning();

  const senderName = await getName(parsed.data.senderId, parsed.data.senderType);

  res.status(201).json({
    id: msg.id,
    senderId: msg.senderId,
    senderType: msg.senderType,
    senderName,
    recipientId: msg.recipientId,
    recipientType: msg.recipientType,
    content: msg.content,
    sentAt: msg.sentAt.toISOString(),
    readAt: msg.readAt?.toISOString() ?? null,
  });
});

router.get("/messages/thread/:userId/:recipientId", async (req, res): Promise<void> => {
  const userId = parseInt(Array.isArray(req.params.userId) ? req.params.userId[0] : req.params.userId, 10);
  const recipientId = parseInt(Array.isArray(req.params.recipientId) ? req.params.recipientId[0] : req.params.recipientId, 10);
  if (isNaN(userId) || isNaN(recipientId)) { res.status(400).json({ error: "Invalid ids" }); return; }

  const userType = req.query.userType as string;
  if (!userType) { res.status(400).json({ error: "userType required" }); return; }

  const otherType = (req.query.recipientType as string) || (userType === "staff" ? "parent" : "staff");

  const messages = await db.select().from(messagesTable).where(
    or(
      and(eq(messagesTable.senderId, userId), eq(messagesTable.senderType, userType), eq(messagesTable.recipientId, recipientId), eq(messagesTable.recipientType, otherType)),
      and(eq(messagesTable.senderId, recipientId), eq(messagesTable.senderType, otherType), eq(messagesTable.recipientId, userId), eq(messagesTable.recipientType, userType))
    )
  ).orderBy(sql`${messagesTable.sentAt} ASC`);

  const result = await Promise.all(messages.map(async msg => ({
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

  res.json(result);
});

router.post("/announcements", async (req, res): Promise<void> => {
  const parsed = SendAnnouncementBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const [ann] = await db.insert(announcementsTable).values({
    staffId: parsed.data.staffId,
    target: parsed.data.target,
    classroomId: parsed.data.classroomId ?? null,
    content: parsed.data.content,
  }).returning();

  const [staff] = await db.select().from(staffTable).where(eq(staffTable.id, parsed.data.staffId));

  res.status(201).json({
    id: ann.id,
    staffId: ann.staffId,
    staffName: staff ? `${staff.firstName} ${staff.lastName}` : "Unknown",
    target: ann.target,
    classroomId: ann.classroomId ?? null,
    content: ann.content,
    sentAt: ann.sentAt.toISOString(),
  });
});

/* ── Admin: all students with their parents (family-centric) ────────── */
router.get("/admin/students", async (req, res): Promise<void> => {
  const students = await db
    .select({ student: studentsTable, classroom: classroomsTable })
    .from(studentsTable)
    .leftJoin(classroomsTable, eq(studentsTable.classroomId, classroomsTable.id))
    .orderBy(studentsTable.firstName);

  const result = await Promise.all(
    students.map(async ({ student, classroom }) => {
      const parentLinks = await db
        .select({ parent: parentsTable })
        .from(studentParentsTable)
        .innerJoin(parentsTable, eq(studentParentsTable.parentId, parentsTable.id))
        .where(eq(studentParentsTable.studentId, student.id));

      return {
        id: student.id,
        firstName: student.firstName,
        lastName: student.lastName,
        classroomName: classroom?.name ?? null,
        parents: parentLinks.map(({ parent }) => ({
          id: parent.id,
          firstName: parent.firstName,
          lastName: parent.lastName,
        })),
      };
    }),
  );

  res.json(result);
});

/* ── Admin: all families with linked students ───────────────────────── */
router.get("/admin/families", async (req, res): Promise<void> => {
  const parents = await db.select().from(parentsTable);

  const result = await Promise.all(
    parents.map(async (parent) => {
      const studentLinks = await db
        .select({ student: studentsTable, classroom: classroomsTable })
        .from(studentParentsTable)
        .innerJoin(studentsTable, eq(studentParentsTable.studentId, studentsTable.id))
        .leftJoin(classroomsTable, eq(studentsTable.classroomId, classroomsTable.id))
        .where(eq(studentParentsTable.parentId, parent.id));

      return {
        id: parent.id,
        firstName: parent.firstName,
        lastName: parent.lastName,
        phone: parent.phone ?? null,
        email: parent.email ?? null,
        students: studentLinks.map(({ student, classroom }) => ({
          id: student.id,
          firstName: student.firstName,
          lastName: student.lastName,
          classroomName: classroom?.name ?? null,
        })),
      };
    }),
  );

  res.json(result);
});

/* ── Parent: list their own students ────────────────────────────────── */
router.get("/parents/:id/students", async (req, res): Promise<void> => {
  const parentId = parseInt(req.params.id, 10);
  if (isNaN(parentId)) { res.status(400).json({ error: "Invalid id" }); return; }

  const links = await db
    .select({ student: studentsTable, classroom: classroomsTable })
    .from(studentParentsTable)
    .innerJoin(studentsTable, eq(studentParentsTable.studentId, studentsTable.id))
    .leftJoin(classroomsTable, eq(studentsTable.classroomId, classroomsTable.id))
    .where(eq(studentParentsTable.parentId, parentId));

  res.json(links.map(({ student, classroom }) => ({
    id: student.id,
    firstName: student.firstName,
    lastName: student.lastName,
    classroomName: classroom?.name ?? null,
  })));
});

router.get("/announcements", async (req, res): Promise<void> => {
  const anns = await db.select({
    ann: announcementsTable,
    staff: staffTable,
  })
    .from(announcementsTable)
    .leftJoin(staffTable, eq(announcementsTable.staffId, staffTable.id))
    .orderBy(sql`${announcementsTable.sentAt} DESC`);

  res.json(anns.map(({ ann, staff }) => ({
    id: ann.id,
    staffId: ann.staffId,
    staffName: staff ? `${staff.firstName} ${staff.lastName}` : "Unknown",
    target: ann.target,
    classroomId: ann.classroomId ?? null,
    content: ann.content,
    sentAt: ann.sentAt.toISOString(),
  })));
});

export default router;
