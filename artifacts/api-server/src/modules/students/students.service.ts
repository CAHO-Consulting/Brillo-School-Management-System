import { db, studentsTable, classroomsTable, attendanceTable, billingPlansTable, studentBillingPlansTable, parentsTable, studentParentsTable, authorizedPickupsTable, auditLogTable } from "@workspace/db";
import { eq, and, sql } from "drizzle-orm";

export type StudentEnrollmentStatus = "active" | "withdrawn" | "archived";

export interface StudentListItemDTO {
  id: number;
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  enrollmentDate: string;
  classroomId: number;
  classroomName: string;
  isCheckedIn: boolean;
  checkInTime: string | null;
  ageMonths: number;
  status: StudentEnrollmentStatus;
  withdrawalDate: string | null;
}

export interface StudentParentDTO {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  relationship: string;
  notificationPush: boolean;
  notificationSms: boolean;
  notificationEmail: boolean;
}

export interface AuthorizedPickupDTO {
  id: number;
  name: string;
  relationship: string;
  idFileName: string | null;
}

export interface BillingPlanSummaryDTO {
  id: number;
  name: string;
  rateCents: number;
  cycle: string;
}

export interface StudentDetailDTO extends StudentListItemDTO {
  parents: StudentParentDTO[];
  authorizedPickups: AuthorizedPickupDTO[];
  billingPlan: BillingPlanSummaryDTO | null;
}

export interface BillingPlanAssignmentDTO {
  id: number;
  studentId: number;
  billingPlanId: number;
  assignedDate: string;
  name: string;
  rateCents: number;
  cycle: string;
}

export function calcAgeMonths(dob: string): number {
  const birth = new Date(dob);
  const now = new Date();
  return (now.getFullYear() - birth.getFullYear()) * 12 + (now.getMonth() - birth.getMonth());
}

export async function getStudentCheckInStatus(studentId: number): Promise<{ isCheckedIn: boolean; checkInTime: string | null }> {
  const today = new Date().toISOString().slice(0, 10);
  const [att] = await db.select().from(attendanceTable)
    .where(and(eq(attendanceTable.studentId, studentId), eq(attendanceTable.date, today)));
  return {
    isCheckedIn: !!(att?.checkInTime && !att?.checkOutTime),
    checkInTime: att?.checkInTime?.toISOString() ?? null,
  };
}

export async function listStudents(filters: {
  classroomId?: number;
  status?: string;
  enrollmentStatus?: StudentEnrollmentStatus | "all";
}): Promise<StudentListItemDTO[]> {
  const conditions = [];
  if (filters.classroomId) conditions.push(eq(studentsTable.classroomId, filters.classroomId));
  if (filters.enrollmentStatus && filters.enrollmentStatus !== "all") {
    conditions.push(eq(studentsTable.status, filters.enrollmentStatus));
  } else if (!filters.enrollmentStatus) {
    // Default: only currently-enrolled students, unless "all" is explicitly requested.
    conditions.push(eq(studentsTable.status, "active"));
  }

  const students = await db.select({ student: studentsTable, classroom: classroomsTable })
    .from(studentsTable)
    .leftJoin(classroomsTable, eq(studentsTable.classroomId, classroomsTable.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined);

  const today = new Date().toISOString().slice(0, 10);
  const result = await Promise.all(students.map(async ({ student, classroom }) => {
    const [att] = await db.select().from(attendanceTable)
      .where(and(eq(attendanceTable.studentId, student.id), eq(attendanceTable.date, today)));
    const isCheckedIn = !!(att?.checkInTime && !att?.checkOutTime);

    return {
      id: student.id,
      firstName: student.firstName,
      lastName: student.lastName,
      dateOfBirth: student.dateOfBirth,
      enrollmentDate: student.enrollmentDate,
      classroomId: student.classroomId,
      classroomName: classroom?.name ?? "",
      isCheckedIn,
      checkInTime: att?.checkInTime?.toISOString() ?? null,
      ageMonths: calcAgeMonths(student.dateOfBirth),
      status: student.status as StudentEnrollmentStatus,
      withdrawalDate: student.withdrawalDate ?? null,
    };
  }));

  if (!filters.status) return result;
  return result.filter((s) => filters.status === "checked_in" ? s.isCheckedIn : !s.isCheckedIn);
}

export async function createStudent(input: {
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  classroomId: number;
  enrollmentDate: string;
}): Promise<StudentListItemDTO> {
  const schoolId = 1;

  const [student] = await db.insert(studentsTable).values({
    schoolId,
    classroomId: input.classroomId,
    firstName: input.firstName,
    lastName: input.lastName,
    dateOfBirth: input.dateOfBirth,
    enrollmentDate: input.enrollmentDate,
  }).returning();

  const [classroom] = await db.select().from(classroomsTable).where(eq(classroomsTable.id, student.classroomId));

  return {
    id: student.id,
    firstName: student.firstName,
    lastName: student.lastName,
    dateOfBirth: student.dateOfBirth,
    enrollmentDate: student.enrollmentDate,
    classroomId: student.classroomId,
    classroomName: classroom?.name ?? "",
    isCheckedIn: false,
    checkInTime: null,
    ageMonths: calcAgeMonths(student.dateOfBirth),
    status: student.status as StudentEnrollmentStatus,
    withdrawalDate: student.withdrawalDate ?? null,
  };
}

export async function updateStudent(id: number, input: {
  firstName?: string;
  lastName?: string;
  dateOfBirth?: string;
  classroomId?: number;
  enrollmentDate?: string;
}): Promise<StudentListItemDTO | null> {
  const updateData = Object.fromEntries(
    Object.entries(input).filter(([, value]) => value !== undefined),
  );

  const [student] = await db.update(studentsTable)
    .set(updateData)
    .where(eq(studentsTable.id, id))
    .returning();
  if (!student) return null;

  const [classroom] = await db.select().from(classroomsTable).where(eq(classroomsTable.id, student.classroomId));
  const { isCheckedIn, checkInTime } = await getStudentCheckInStatus(id);

  return {
    id: student.id,
    firstName: student.firstName,
    lastName: student.lastName,
    dateOfBirth: student.dateOfBirth,
    enrollmentDate: student.enrollmentDate,
    classroomId: student.classroomId,
    classroomName: classroom?.name ?? "",
    isCheckedIn,
    checkInTime,
    ageMonths: calcAgeMonths(student.dateOfBirth),
    status: student.status as StudentEnrollmentStatus,
    withdrawalDate: student.withdrawalDate ?? null,
  };
}

// Marks a student withdrawn and audit-logs who did it and why.
export async function withdrawStudent(id: number, input: {
  staffId: number;
  withdrawalDate: string;
  reason?: string;
}): Promise<StudentListItemDTO | null> {
  const [student] = await db.update(studentsTable)
    .set({ status: "withdrawn", withdrawalDate: input.withdrawalDate })
    .where(eq(studentsTable.id, id))
    .returning();
  if (!student) return null;

  await db.insert(auditLogTable).values({
    staffId: input.staffId,
    action: "withdraw_student",
    entityType: "students",
    entityId: id,
    oldValue: null,
    newValue: JSON.stringify({ status: "withdrawn", withdrawalDate: input.withdrawalDate, reason: input.reason ?? null }),
  });

  const [classroom] = await db.select().from(classroomsTable).where(eq(classroomsTable.id, student.classroomId));
  const { isCheckedIn, checkInTime } = await getStudentCheckInStatus(id);

  return {
    id: student.id,
    firstName: student.firstName,
    lastName: student.lastName,
    dateOfBirth: student.dateOfBirth,
    enrollmentDate: student.enrollmentDate,
    classroomId: student.classroomId,
    classroomName: classroom?.name ?? "",
    isCheckedIn,
    checkInTime,
    ageMonths: calcAgeMonths(student.dateOfBirth),
    status: student.status as StudentEnrollmentStatus,
    withdrawalDate: student.withdrawalDate ?? null,
  };
}

export async function getStudentDetail(id: number): Promise<StudentDetailDTO | null> {
  const [student] = await db.select().from(studentsTable).where(eq(studentsTable.id, id));
  if (!student) return null;

  const [classroom] = await db.select().from(classroomsTable).where(eq(classroomsTable.id, student.classroomId));

  const parentLinks = await db.select({ parent: parentsTable, relationship: studentParentsTable.relationship })
    .from(studentParentsTable)
    .innerJoin(parentsTable, eq(studentParentsTable.parentId, parentsTable.id))
    .where(eq(studentParentsTable.studentId, id));

  const pickups = await db.select().from(authorizedPickupsTable).where(eq(authorizedPickupsTable.studentId, id));

  const [planLink] = await db.select({ sbp: studentBillingPlansTable, plan: billingPlansTable })
    .from(studentBillingPlansTable)
    .innerJoin(billingPlansTable, eq(studentBillingPlansTable.billingPlanId, billingPlansTable.id))
    .where(eq(studentBillingPlansTable.studentId, id))
    .orderBy(sql`${studentBillingPlansTable.assignedDate} DESC`)
    .limit(1);

  const { isCheckedIn, checkInTime } = await getStudentCheckInStatus(id);

  return {
    id: student.id,
    firstName: student.firstName,
    lastName: student.lastName,
    dateOfBirth: student.dateOfBirth,
    enrollmentDate: student.enrollmentDate,
    classroomId: student.classroomId,
    classroomName: classroom?.name ?? "",
    isCheckedIn,
    checkInTime,
    ageMonths: calcAgeMonths(student.dateOfBirth),
    status: student.status as StudentEnrollmentStatus,
    withdrawalDate: student.withdrawalDate ?? null,
    parents: parentLinks.map(({ parent, relationship }) => ({
      id: parent.id,
      firstName: parent.firstName,
      lastName: parent.lastName,
      email: parent.email,
      phone: parent.phone,
      relationship,
      notificationPush: parent.notificationPush,
      notificationSms: parent.notificationSms,
      notificationEmail: parent.notificationEmail,
    })),
    authorizedPickups: pickups.map((p) => ({ id: p.id, name: p.name, relationship: p.relationship, idFileName: p.idFileName ?? null })),
    billingPlan: planLink ? {
      id: planLink.sbp.billingPlanId,
      name: planLink.sbp.snapshotName ?? planLink.plan.name,
      rateCents: planLink.sbp.snapshotRateCents ?? planLink.plan.rateCents,
      cycle: planLink.sbp.snapshotCycle ?? planLink.plan.cycle,
    } : null,
  };
}

// Assign (or reassign) a billing plan to a student — snapshots the template at this moment
export async function assignBillingPlan(studentId: number, billingPlanId: number): Promise<BillingPlanAssignmentDTO | null> {
  const [template] = await db.select().from(billingPlansTable).where(eq(billingPlansTable.id, billingPlanId));
  if (!template) return null;

  const todayStr = new Date().toISOString().slice(0, 10);

  const [assignment] = await db.insert(studentBillingPlansTable).values({
    studentId,
    billingPlanId: template.id,
    assignedDate: todayStr,
    snapshotName: template.name,
    snapshotRateCents: template.rateCents,
    snapshotCycle: template.cycle,
  }).returning();

  return {
    id: assignment.id,
    studentId: assignment.studentId,
    billingPlanId: assignment.billingPlanId,
    assignedDate: assignment.assignedDate,
    name: assignment.snapshotName!,
    rateCents: assignment.snapshotRateCents!,
    cycle: assignment.snapshotCycle!,
  };
}
