import { db, attendanceTable, studentsTable, schoolsTable, feePlansTable, invoicesTable, invoiceLineItemsTable } from "@workspace/db";
import { eq, and, sql, inArray } from "drizzle-orm";
import { logger } from "../../lib/logger";

export interface AttendanceRecordDTO {
  id: number | null;
  studentId: number | null;
  firstName: string;
  lastName: string;
  studentName: string;
  date: string;
  checkInTime: string | null;
  checkOutTime: string | null;
  dropOffPerson: string | null;
  pickupPerson: string | null;
  pickupAuthorized: boolean | null;
  absenceReason: string | null;
  latePickupFeeCents: number | null;
}

export interface StudentAttendanceStatusDTO {
  studentId: number;
  date: string;
  status: "not_here" | "checked_in" | "checked_out" | "absent";
  checkInTime: string | null;
  checkOutTime: string | null;
  dropOffPerson: string | null;
  pickupPerson: string | null;
  pickupAuthorized: boolean | null;
  absenceReason?: string | null;
}

function toDTO(
  att: typeof attendanceTable.$inferSelect | null,
  student: typeof studentsTable.$inferSelect | null,
): AttendanceRecordDTO {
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
    latePickupFeeCents: null,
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

export async function checkInStudent(studentId: number, dropOffPerson: string | null): Promise<AttendanceRecordDTO> {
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
  return toDTO(record, student ?? null);
}

export async function checkOutStudent(
  studentId: number,
  pickupPerson: string | null,
  pickupAuthorized: boolean,
): Promise<AttendanceRecordDTO | null> {
  const today = new Date().toISOString().slice(0, 10);
  const checkOutTime = new Date();

  const [record] = await db.update(attendanceTable)
    .set({ checkOutTime, pickupPerson: pickupPerson ?? null, pickupAuthorized: pickupAuthorized ?? false })
    .where(and(eq(attendanceTable.studentId, studentId), eq(attendanceTable.date, today)))
    .returning();
  if (!record) return null;

  const [student] = await db.select().from(studentsTable).where(eq(studentsTable.id, studentId));

  let latePickupFeeCents: number | null = null;
  try {
    latePickupFeeCents = await checkAndCreateLatePickupFee(studentId, checkOutTime);
  } catch (err) {
    logger.error({ err, studentId }, "Failed to create late pickup fee");
  }

  const result = toDTO(record, student ?? null);
  result.latePickupFeeCents = latePickupFeeCents;
  return result;
}

export async function logAbsence(studentId: number, reason: string): Promise<void> {
  const today = new Date().toISOString().slice(0, 10);
  const existing = await db.select().from(attendanceTable)
    .where(and(eq(attendanceTable.studentId, studentId), eq(attendanceTable.date, today)));

  if (existing.length > 0) {
    await db.update(attendanceTable).set({ absenceReason: reason })
      .where(and(eq(attendanceTable.studentId, studentId), eq(attendanceTable.date, today)));
  } else {
    await db.insert(attendanceTable).values({ studentId, date: today, absenceReason: reason });
  }
}

export async function listClassroomAttendance(classroomId: number, date: string): Promise<AttendanceRecordDTO[]> {
  const students = await db.select().from(studentsTable)
    .where(eq(studentsTable.classroomId, classroomId));
  if (students.length === 0) return [];

  const studentIds = students.map((s) => s.id);
  const attRecords = await db.select().from(attendanceTable)
    .where(and(inArray(attendanceTable.studentId, studentIds), eq(attendanceTable.date, date)));

  const recordMap = new Map(attRecords.map((r) => [r.studentId, r]));

  return students.map((student) => toDTO(recordMap.get(student.id) ?? null, student));
}

export async function getStudentAttendanceStatus(studentId: number): Promise<StudentAttendanceStatusDTO> {
  const today = new Date().toISOString().slice(0, 10);
  const [att] = await db.select().from(attendanceTable)
    .where(and(eq(attendanceTable.studentId, studentId), eq(attendanceTable.date, today)));

  if (!att) {
    return {
      studentId,
      date: today,
      status: "not_here",
      checkInTime: null,
      checkOutTime: null,
      dropOffPerson: null,
      pickupPerson: null,
      pickupAuthorized: null,
    };
  }

  const status = att.checkOutTime ? "checked_out" : att.checkInTime ? "checked_in" : att.absenceReason ? "absent" : "not_here";
  return {
    studentId: att.studentId,
    date: att.date,
    status,
    checkInTime: att.checkInTime?.toISOString() ?? null,
    checkOutTime: att.checkOutTime?.toISOString() ?? null,
    dropOffPerson: att.dropOffPerson ?? null,
    pickupPerson: att.pickupPerson ?? null,
    pickupAuthorized: att.pickupAuthorized ?? null,
    absenceReason: att.absenceReason ?? null,
  };
}

export async function listTodayAttendance(): Promise<AttendanceRecordDTO[]> {
  const today = new Date().toISOString().slice(0, 10);
  const records = await db.select({ att: attendanceTable, student: studentsTable })
    .from(attendanceTable)
    .leftJoin(studentsTable, eq(attendanceTable.studentId, studentsTable.id))
    .where(eq(attendanceTable.date, today));

  return records.map(({ att, student }) => toDTO(att, student));
}
