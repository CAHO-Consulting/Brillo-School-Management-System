import { db, infantLogsTable, staffTable, studentsTable } from "@workspace/db";
import { eq, and, sql, inArray, desc } from "drizzle-orm";

export interface InfantLogDTO {
  id: number;
  studentId: number;
  studentName?: string;
  staffId: number;
  staffName: string;
  logType: string;
  loggedAt: string;
  feedAmount: number | null;
  feedType: string | null;
  diaperType: string | null;
  mood: null;
  napDuration: number | null;
  notes: string | null;
}

export interface CreateInfantLogInput {
  studentId: number;
  staffId: number;
  logType: string;
  feedAmount?: number;
  feedType?: string;
  diaperType?: string;
  napDurationMinutes?: number;
  notes?: string;
  mood?: string;
}

function napMinutes(napStart: Date | null, napEnd: Date | null): number | null {
  if (!napStart || !napEnd) return null;
  return Math.round((napEnd.getTime() - napStart.getTime()) / 60000);
}

function toDTO(
  log: typeof infantLogsTable.$inferSelect,
  staff: typeof staffTable.$inferSelect | null,
  student?: typeof studentsTable.$inferSelect | null,
): InfantLogDTO {
  return {
    id: log.id,
    studentId: log.studentId,
    ...(student !== undefined ? { studentName: student ? `${student.firstName} ${student.lastName}` : "Unknown" } : {}),
    staffId: log.staffId,
    staffName: staff ? `${staff.firstName} ${staff.lastName}` : "Unknown",
    logType: log.logType,
    loggedAt: log.loggedAt.toISOString(),
    feedAmount: log.feedingAmountMl ?? null,
    feedType: log.feedingType ?? null,
    diaperType: log.diaperType ?? null,
    mood: null,
    napDuration: napMinutes(log.napStart, log.napEnd),
    notes: log.healthNote ?? null,
  };
}

export async function listTodayLogsForStudent(studentId: number): Promise<InfantLogDTO[]> {
  const today = new Date().toISOString().slice(0, 10);

  const rows = await db.select({ log: infantLogsTable, staff: staffTable })
    .from(infantLogsTable)
    .leftJoin(staffTable, eq(infantLogsTable.staffId, staffTable.id))
    .where(and(eq(infantLogsTable.studentId, studentId), sql`DATE(${infantLogsTable.loggedAt}) = ${today}`))
    .orderBy(desc(infantLogsTable.loggedAt));

  return rows.map(({ log, staff }) => toDTO(log, staff));
}

export async function listTodayLogsForClassroom(classroomId: number): Promise<InfantLogDTO[]> {
  const today = new Date().toISOString().slice(0, 10);

  const students = await db.select().from(studentsTable)
    .where(eq(studentsTable.classroomId, classroomId));
  const studentIds = students.map((s) => s.id);
  if (studentIds.length === 0) return [];

  const rows = await db.select({ log: infantLogsTable, staff: staffTable, student: studentsTable })
    .from(infantLogsTable)
    .leftJoin(staffTable, eq(infantLogsTable.staffId, staffTable.id))
    .leftJoin(studentsTable, eq(infantLogsTable.studentId, studentsTable.id))
    .where(and(
      inArray(infantLogsTable.studentId, studentIds),
      sql`DATE(${infantLogsTable.loggedAt}) = ${today}`
    ))
    .orderBy(desc(infantLogsTable.loggedAt));

  return rows.map(({ log, staff, student }) => toDTO(log, staff, student));
}

export async function createInfantLog(input: CreateInfantLogInput): Promise<InfantLogDTO> {
  let napStart: Date | null = null;
  let napEnd: Date | null = null;
  if (input.logType === "nap" && input.napDurationMinutes) {
    napEnd = new Date();
    napStart = new Date(napEnd.getTime() - Number(input.napDurationMinutes) * 60000);
  }

  const [log] = await db.insert(infantLogsTable).values({
    studentId: input.studentId,
    staffId: input.staffId,
    logType: input.logType,
    feedingAmountMl: input.feedAmount ? Number(input.feedAmount) : null,
    feedingType: input.feedType ?? null,
    diaperType: input.diaperType ?? null,
    napStart: napStart ?? undefined,
    napEnd: napEnd ?? undefined,
    healthNote: input.notes ?? input.mood ?? null,
  }).returning();

  const [staff] = await db.select().from(staffTable).where(eq(staffTable.id, input.staffId));
  return toDTO(log, staff ?? null);
}
