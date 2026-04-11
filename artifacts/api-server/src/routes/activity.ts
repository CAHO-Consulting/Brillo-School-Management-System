import { Router, type IRouter } from "express";
import { db, activityPostsTable, activityPostStudentsTable, infantLogsTable, staffTable, studentsTable, classroomsTable } from "@workspace/db";
import { eq, and, sql, inArray, desc } from "drizzle-orm";

const router: IRouter = Router();

async function formatPost(post: any, staff: any) {
  const allLinks = await db.select({ studentId: activityPostStudentsTable.studentId })
    .from(activityPostStudentsTable)
    .where(eq(activityPostStudentsTable.activityPostId, post.id));
  return {
    id: post.id,
    staffId: post.staffId,
    staffName: staff ? `${staff.firstName} ${staff.lastName}` : "Unknown",
    content: post.content,
    photoUrl: post.photoUrl ?? null,
    createdAt: post.createdAt.toISOString(),
    studentIds: allLinks.map((l: any) => l.studentId),
  };
}

// Activity posts for a student
router.get("/students/:id/activity", async (req, res): Promise<void> => {
  const studentId = parseInt(req.params.id, 10);
  if (isNaN(studentId)) { res.status(400).json({ error: "Invalid id" }); return; }

  const postLinks = await db.select({ activityPostId: activityPostStudentsTable.activityPostId })
    .from(activityPostStudentsTable)
    .where(eq(activityPostStudentsTable.studentId, studentId));

  const postIds = postLinks.map((l: any) => l.activityPostId);
  if (postIds.length === 0) { res.json([]); return; }

  const posts = await db.select({ post: activityPostsTable, staff: staffTable })
    .from(activityPostsTable)
    .leftJoin(staffTable, eq(activityPostsTable.staffId, staffTable.id))
    .where(inArray(activityPostsTable.id, postIds))
    .orderBy(desc(activityPostsTable.createdAt));

  const result = await Promise.all(posts.map(({ post, staff }) => formatPost(post, staff)));
  res.json(result);
});

// Also support /api/activity?studentId=X
router.get("/activity", async (req, res): Promise<void> => {
  const studentIdParam = req.query.studentId ? parseInt(req.query.studentId as string, 10) : null;
  const classroomIdParam = req.query.classroomId ? parseInt(req.query.classroomId as string, 10) : null;

  if (studentIdParam && !isNaN(studentIdParam)) {
    const postLinks = await db.select({ activityPostId: activityPostStudentsTable.activityPostId })
      .from(activityPostStudentsTable)
      .where(eq(activityPostStudentsTable.studentId, studentIdParam));

    const postIds = postLinks.map((l: any) => l.activityPostId);
    if (postIds.length === 0) { res.json([]); return; }

    const posts = await db.select({ post: activityPostsTable, staff: staffTable })
      .from(activityPostsTable)
      .leftJoin(staffTable, eq(activityPostsTable.staffId, staffTable.id))
      .where(inArray(activityPostsTable.id, postIds))
      .orderBy(desc(activityPostsTable.createdAt));

    const result = await Promise.all(posts.map(({ post, staff }) => formatPost(post, staff)));
    res.json(result);
    return;
  }

  // All recent activity
  const posts = await db.select({ post: activityPostsTable, staff: staffTable })
    .from(activityPostsTable)
    .leftJoin(staffTable, eq(activityPostsTable.staffId, staffTable.id))
    .orderBy(desc(activityPostsTable.createdAt))
    .limit(50);

  const result = await Promise.all(posts.map(({ post, staff }) => formatPost(post, staff)));
  res.json(result);
});

// Activity posts for a classroom
router.get("/activity/classroom/:classroomId", async (req, res): Promise<void> => {
  const classroomId = parseInt(req.params.classroomId, 10);
  if (isNaN(classroomId)) { res.status(400).json({ error: "Invalid classroomId" }); return; }

  const students = await db.select().from(studentsTable)
    .where(eq(studentsTable.classroomId, classroomId));
  const studentIds = students.map((s: any) => s.id);
  if (studentIds.length === 0) { res.json([]); return; }

  const postLinks = await db.select({ activityPostId: activityPostStudentsTable.activityPostId })
    .from(activityPostStudentsTable)
    .where(inArray(activityPostStudentsTable.studentId, studentIds));

  const postIds = [...new Set(postLinks.map((l: any) => l.activityPostId))];
  if (postIds.length === 0) { res.json([]); return; }

  const posts = await db.select({ post: activityPostsTable, staff: staffTable })
    .from(activityPostsTable)
    .leftJoin(staffTable, eq(activityPostsTable.staffId, staffTable.id))
    .where(inArray(activityPostsTable.id, postIds))
    .orderBy(desc(activityPostsTable.createdAt));

  const result = await Promise.all(posts.map(({ post, staff }) => formatPost(post, staff)));
  res.json(result);
});

// Create activity post
router.post("/activity", async (req, res): Promise<void> => {
  const { staffId, content, photoUrl, studentIds } = req.body;
  if (!staffId || !content) { res.status(400).json({ error: "staffId and content required" }); return; }

  const [post] = await db.insert(activityPostsTable).values({
    staffId,
    content,
    photoUrl: photoUrl ?? null,
  }).returning();

  const sids = Array.isArray(studentIds) ? studentIds : [];
  if (sids.length > 0) {
    await db.insert(activityPostStudentsTable).values(
      sids.map((sid: number) => ({ activityPostId: post.id, studentId: sid }))
    );
  }

  const [staff] = await db.select().from(staffTable).where(eq(staffTable.id, staffId));
  const result = await formatPost(post, staff);
  res.status(201).json(result);
});

// Create activity post (legacy route)
router.post("/activity-posts", async (req, res): Promise<void> => {
  req.url = "/activity";
  return (router as any).handle(req, res, () => {});
});

// Infant logs for a student (today)
router.get("/infant-logs/:studentId", async (req, res): Promise<void> => {
  const studentId = parseInt(req.params.studentId, 10);
  if (isNaN(studentId)) { res.status(400).json({ error: "Invalid studentId" }); return; }
  const today = new Date().toISOString().slice(0, 10);

  const logs = await db.select({ log: infantLogsTable, staff: staffTable })
    .from(infantLogsTable)
    .leftJoin(staffTable, eq(infantLogsTable.staffId, staffTable.id))
    .where(and(eq(infantLogsTable.studentId, studentId), sql`DATE(${infantLogsTable.loggedAt}) = ${today}`))
    .orderBy(desc(infantLogsTable.loggedAt));

  res.json(logs.map(({ log, staff }) => ({
    id: log.id,
    studentId: log.studentId,
    staffId: log.staffId,
    staffName: staff ? `${staff.firstName} ${staff.lastName}` : "Unknown",
    logType: log.logType,
    loggedAt: log.loggedAt.toISOString(),
    feedAmount: log.feedingAmountMl ?? null,
    feedType: log.feedingType ?? null,
    diaperType: log.diaperType ?? null,
    mood: null,
    napDuration: log.napStart && log.napEnd
      ? Math.round((new Date(log.napEnd).getTime() - new Date(log.napStart).getTime()) / 60000)
      : null,
    notes: log.healthNote ?? null,
  })));
});

// Legacy route
router.get("/students/:id/infant-logs", async (req, res): Promise<void> => {
  const studentId = parseInt(req.params.id, 10);
  if (isNaN(studentId)) { res.status(400).json({ error: "Invalid id" }); return; }
  req.params.studentId = req.params.id;
  const today = new Date().toISOString().slice(0, 10);

  const logs = await db.select({ log: infantLogsTable, staff: staffTable })
    .from(infantLogsTable)
    .leftJoin(staffTable, eq(infantLogsTable.staffId, staffTable.id))
    .where(and(eq(infantLogsTable.studentId, studentId), sql`DATE(${infantLogsTable.loggedAt}) = ${today}`))
    .orderBy(desc(infantLogsTable.loggedAt));

  res.json(logs.map(({ log, staff }) => ({
    id: log.id,
    studentId: log.studentId,
    staffId: log.staffId,
    staffName: staff ? `${staff.firstName} ${staff.lastName}` : "Unknown",
    logType: log.logType,
    loggedAt: log.loggedAt.toISOString(),
    feedAmount: log.feedingAmountMl ?? null,
    feedType: log.feedingType ?? null,
    diaperType: log.diaperType ?? null,
    napDuration: log.napStart && log.napEnd
      ? Math.round((new Date(log.napEnd).getTime() - new Date(log.napStart).getTime()) / 60000)
      : null,
    notes: log.healthNote ?? null,
  })));
});

// Infant logs for a classroom (today)
router.get("/infant-logs/classroom/:classroomId", async (req, res): Promise<void> => {
  const classroomId = parseInt(req.params.classroomId, 10);
  if (isNaN(classroomId)) { res.status(400).json({ error: "Invalid classroomId" }); return; }
  const today = new Date().toISOString().slice(0, 10);

  const students = await db.select().from(studentsTable)
    .where(eq(studentsTable.classroomId, classroomId));
  const studentIds = students.map((s: any) => s.id);
  if (studentIds.length === 0) { res.json([]); return; }

  const logs = await db.select({ log: infantLogsTable, staff: staffTable, student: studentsTable })
    .from(infantLogsTable)
    .leftJoin(staffTable, eq(infantLogsTable.staffId, staffTable.id))
    .leftJoin(studentsTable, eq(infantLogsTable.studentId, studentsTable.id))
    .where(and(
      inArray(infantLogsTable.studentId, studentIds),
      sql`DATE(${infantLogsTable.loggedAt}) = ${today}`
    ))
    .orderBy(desc(infantLogsTable.loggedAt));

  res.json(logs.map(({ log, staff, student }) => ({
    id: log.id,
    studentId: log.studentId,
    studentName: student ? `${student.firstName} ${student.lastName}` : "Unknown",
    staffId: log.staffId,
    staffName: staff ? `${staff.firstName} ${staff.lastName}` : "Unknown",
    logType: log.logType,
    loggedAt: log.loggedAt.toISOString(),
    feedAmount: log.feedingAmountMl ?? null,
    feedType: log.feedingType ?? null,
    diaperType: log.diaperType ?? null,
    napDuration: log.napStart && log.napEnd
      ? Math.round((new Date(log.napEnd).getTime() - new Date(log.napStart).getTime()) / 60000)
      : null,
    notes: log.healthNote ?? null,
  })));
});

// Create infant log
router.post("/infant-logs", async (req, res): Promise<void> => {
  const { studentId, staffId, logType, feedAmount, feedType, diaperType, napDurationMinutes, notes, mood } = req.body;
  if (!studentId || !staffId || !logType) { res.status(400).json({ error: "studentId, staffId, logType required" }); return; }

  let napStart: Date | null = null;
  let napEnd: Date | null = null;
  if (logType === "nap" && napDurationMinutes) {
    napEnd = new Date();
    napStart = new Date(napEnd.getTime() - Number(napDurationMinutes) * 60000);
  }

  const [log] = await db.insert(infantLogsTable).values({
    studentId,
    staffId,
    logType,
    feedingAmountMl: feedAmount ? Number(feedAmount) : null,
    feedingType: feedType ?? null,
    diaperType: diaperType ?? null,
    napStart: napStart ?? undefined,
    napEnd: napEnd ?? undefined,
    healthNote: notes ?? mood ?? null,
  }).returning();

  const [staff] = await db.select().from(staffTable).where(eq(staffTable.id, staffId));

  res.status(201).json({
    id: log.id,
    studentId: log.studentId,
    staffId: log.staffId,
    staffName: staff ? `${staff.firstName} ${staff.lastName}` : "Unknown",
    logType: log.logType,
    loggedAt: log.loggedAt.toISOString(),
    feedAmount: log.feedingAmountMl ?? null,
    feedType: log.feedingType ?? null,
    notes: log.healthNote ?? null,
  });
});

export default router;
