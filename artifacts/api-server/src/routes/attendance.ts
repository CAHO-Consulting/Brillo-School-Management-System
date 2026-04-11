import { Router, type IRouter } from "express";
import { db, attendanceTable, studentsTable } from "@workspace/db";
import { eq, and, sql, inArray } from "drizzle-orm";

const router: IRouter = Router();

function mapRecord(att: any, student: any) {
  const today = new Date().toISOString().slice(0, 10);
  return {
    id: att?.id ?? null,
    studentId: att?.studentId ?? student?.id ?? null,
    firstName: student?.firstName ?? "Unknown",
    lastName: student?.lastName ?? "",
    studentName: student ? `${student.firstName} ${student.lastName}` : "Unknown",
    date: att?.date ?? today,
    checkInTime: att?.checkInTime?.toISOString() ?? null,
    checkOutTime: att?.checkOutTime?.toISOString() ?? null,
    dropOffPerson: att?.dropOffPerson ?? null,
    pickupPerson: att?.pickupPerson ?? null,
    pickupAuthorized: att?.pickupAuthorized ?? null,
    absenceReason: att?.absenceReason ?? null,
  };
}

// Check-in (both /check-in and /checkin)
async function handleCheckIn(req: any, res: any): Promise<void> {
  const { studentId, dropOffPerson } = req.body;
  if (!studentId) { res.status(400).json({ error: "studentId required" }); return; }
  const today = new Date().toISOString().slice(0, 10);
  const existing = await db.select().from(attendanceTable)
    .where(and(eq(attendanceTable.studentId, studentId), eq(attendanceTable.date, today)));
  let record;
  if (existing.length > 0) {
    [record] = await db.update(attendanceTable)
      .set({ checkInTime: new Date(), dropOffPerson: dropOffPerson ?? null })
      .where(and(eq(attendanceTable.studentId, studentId), eq(attendanceTable.date, today)))
      .returning();
  } else {
    [record] = await db.insert(attendanceTable).values({
      studentId, date: today, checkInTime: new Date(), dropOffPerson: dropOffPerson ?? null,
    }).returning();
  }
  const [student] = await db.select().from(studentsTable).where(eq(studentsTable.id, studentId));
  res.json(mapRecord(record, student));
}

router.post("/attendance/check-in", handleCheckIn);
router.post("/attendance/checkin", handleCheckIn);

// Check-out (both /check-out and /checkout)
async function handleCheckOut(req: any, res: any): Promise<void> {
  const { studentId, pickupPerson, pickupAuthorized } = req.body;
  if (!studentId) { res.status(400).json({ error: "studentId required" }); return; }
  const today = new Date().toISOString().slice(0, 10);
  const [record] = await db.update(attendanceTable)
    .set({ checkOutTime: new Date(), pickupPerson: pickupPerson ?? null, pickupAuthorized: pickupAuthorized ?? false })
    .where(and(eq(attendanceTable.studentId, studentId), eq(attendanceTable.date, today)))
    .returning();
  if (!record) { res.status(404).json({ error: "No check-in record found for today" }); return; }
  const [student] = await db.select().from(studentsTable).where(eq(studentsTable.id, studentId));
  res.json(mapRecord(record, student));
}

router.post("/attendance/check-out", handleCheckOut);
router.post("/attendance/checkout", handleCheckOut);

// Log absence
router.post("/attendance/absence", async (req, res): Promise<void> => {
  const { studentId, reason } = req.body;
  if (!studentId) { res.status(400).json({ error: "studentId required" }); return; }
  const today = new Date().toISOString().slice(0, 10);
  const existing = await db.select().from(attendanceTable)
    .where(and(eq(attendanceTable.studentId, studentId), eq(attendanceTable.date, today)));
  if (existing.length > 0) {
    await db.update(attendanceTable).set({ absenceReason: reason })
      .where(and(eq(attendanceTable.studentId, studentId), eq(attendanceTable.date, today)));
  } else {
    await db.insert(attendanceTable).values({ studentId, date: today, absenceReason: reason });
  }
  res.json({ message: "Absence logged" });
});

// Classroom attendance for a specific date
router.get("/attendance/classroom/:classroomId", async (req, res): Promise<void> => {
  const classroomId = parseInt(req.params.classroomId, 10);
  if (isNaN(classroomId)) { res.status(400).json({ error: "Invalid classroomId" }); return; }
  const date = (req.query.date as string) ?? new Date().toISOString().slice(0, 10);

  const students = await db.select().from(studentsTable)
    .where(eq(studentsTable.classroomId, classroomId));

  if (students.length === 0) { res.json([]); return; }

  const studentIds = students.map(s => s.id);
  const attRecords = await db.select().from(attendanceTable)
    .where(and(inArray(attendanceTable.studentId, studentIds), eq(attendanceTable.date, date)));

  const recordMap = new Map(attRecords.map(r => [r.studentId, r]));

  res.json(students.map(student => mapRecord(recordMap.get(student.id) ?? null, student)));
});

// All attendance today
router.get("/attendance/today", async (_req, res): Promise<void> => {
  const today = new Date().toISOString().slice(0, 10);
  const records = await db.select({ att: attendanceTable, student: studentsTable })
    .from(attendanceTable)
    .leftJoin(studentsTable, eq(attendanceTable.studentId, studentsTable.id))
    .where(eq(attendanceTable.date, today));
  res.json(records.map(({ att, student }) => mapRecord(att, student)));
});

export default router;
