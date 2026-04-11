import { Router, type IRouter } from "express";
import { db, attendanceTable, studentsTable, schoolsTable, feePlansTable, invoicesTable, invoiceLineItemsTable } from "@workspace/db";
import { eq, and, sql, inArray } from "drizzle-orm";
import { logger } from "../lib/logger";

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
    latePickupFeeCents: null as number | null,
  };
}

async function checkAndCreateLatePickupFee(studentId: number, checkOutTime: Date): Promise<number | null> {
  const [school] = await db.select().from(schoolsTable).limit(1 as any);
  if (!school) return null;

  const closingHour = school.closingHour ?? 18;
  const graceMinutes = school.latePickupGraceMinutes ?? 10;

  const closingTime = new Date(checkOutTime);
  closingTime.setHours(closingHour, 0, 0, 0);

  const graceDeadline = new Date(closingTime.getTime() + graceMinutes * 60 * 1000);

  if (checkOutTime <= graceDeadline) return null;

  const todayStr = checkOutTime.toISOString().slice(0, 10);

  const existingFee = await db.select().from(invoiceLineItemsTable)
    .innerJoin(invoicesTable, eq(invoiceLineItemsTable.invoiceId, invoicesTable.id))
    .where(and(
      eq(invoicesTable.studentId, studentId),
      eq(invoicesTable.issuedDate, todayStr),
      eq(invoiceLineItemsTable.lineType, "fee"),
      sql`${invoiceLineItemsTable.description} LIKE 'Late Pickup Fee%'`
    ))
    .limit(1 as any);

  if (existingFee.length > 0) {
    logger.info({ studentId, date: todayStr }, "Late pickup fee already exists for today, skipping");
    return null;
  }

  const [lateFeePlan] = await db.select().from(feePlansTable)
    .where(eq(feePlansTable.name, "Late Pickup Fee"));

  const feeCents = lateFeePlan?.amountCents ?? 2500;

  const dueDateStr = new Date(checkOutTime.getTime() + 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

  const [invoice] = await db.insert(invoicesTable).values({
    studentId,
    issuedDate: todayStr,
    dueDate: dueDateStr,
    status: "due",
    totalCents: feeCents,
  }).returning();

  await db.insert(invoiceLineItemsTable).values({
    invoiceId: invoice.id,
    description: `Late Pickup Fee – ${todayStr}`,
    amountCents: feeCents,
    lineType: "fee",
  });

  logger.info({ studentId, invoiceId: invoice.id, feeCents }, "Late pickup fee auto-created");

  return feeCents;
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
  const checkOutTime = new Date();
  const [record] = await db.update(attendanceTable)
    .set({ checkOutTime, pickupPerson: pickupPerson ?? null, pickupAuthorized: pickupAuthorized ?? false })
    .where(and(eq(attendanceTable.studentId, studentId), eq(attendanceTable.date, today)))
    .returning();
  if (!record) { res.status(404).json({ error: "No check-in record found for today" }); return; }
  const [student] = await db.select().from(studentsTable).where(eq(studentsTable.id, studentId));

  let latePickupFeeCents: number | null = null;
  try {
    latePickupFeeCents = await checkAndCreateLatePickupFee(studentId, checkOutTime);
  } catch (err) {
    logger.error({ err, studentId }, "Failed to create late pickup fee");
  }

  const result = mapRecord(record, student);
  result.latePickupFeeCents = latePickupFeeCents;
  res.json(result);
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

// Today's attendance record for a single student (parent view)
router.get("/attendance/student/:studentId", async (req, res): Promise<void> => {
  const studentId = parseInt(req.params.studentId, 10);
  if (isNaN(studentId)) { res.status(400).json({ error: "Invalid studentId" }); return; }
  const today = new Date().toISOString().slice(0, 10);
  const [att] = await db.select().from(attendanceTable)
    .where(and(eq(attendanceTable.studentId, studentId), eq(attendanceTable.date, today)));
  if (!att) {
    res.json({
      studentId,
      date: today,
      status: "not_here",
      checkInTime: null,
      checkOutTime: null,
      dropOffPerson: null,
      pickupPerson: null,
      pickupAuthorized: null,
    });
    return;
  }
  const status = att.checkOutTime ? "checked_out" : att.checkInTime ? "checked_in" : att.absenceReason ? "absent" : "not_here";
  res.json({
    studentId: att.studentId,
    date: att.date,
    status,
    checkInTime: att.checkInTime?.toISOString() ?? null,
    checkOutTime: att.checkOutTime?.toISOString() ?? null,
    dropOffPerson: att.dropOffPerson ?? null,
    pickupPerson: att.pickupPerson ?? null,
    pickupAuthorized: att.pickupAuthorized ?? null,
    absenceReason: att.absenceReason ?? null,
  });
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
