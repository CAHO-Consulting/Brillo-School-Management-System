import { db, clockRecordsTable, staffTable, auditLogTable } from "@workspace/db";
import { eq, and, sql, desc } from "drizzle-orm";

export interface ClockRecordDTO {
  id: number;
  staffId: number;
  clockIn: string;
  clockOut: string | null;
  totalHours: number | null;
  editedBy: number | null;
  editedAt: string | null;
}

export interface ClockRecordWithStaffNameDTO {
  id: number;
  staffId: number;
  staffName: string;
  clockIn: string;
  clockOut: string | null;
}

export interface WeeklyHoursDTO {
  currentWeekHours: number;
  dailyBreakdown: { date: string; hours: number }[];
  previousWeeks: { weekStart: string; totalHours: number }[];
}

function calcTotalHours(clockIn: Date, clockOut: Date | null): number | null {
  if (!clockOut) return null;
  return Math.round((clockOut.getTime() - clockIn.getTime()) / 1000 / 60 / 60 * 100) / 100;
}

function toDTO(r: typeof clockRecordsTable.$inferSelect): ClockRecordDTO {
  return {
    id: r.id,
    staffId: r.staffId,
    clockIn: r.clockIn.toISOString(),
    clockOut: r.clockOut?.toISOString() ?? null,
    totalHours: calcTotalHours(r.clockIn, r.clockOut ?? null),
    editedBy: r.editedBy ?? null,
    editedAt: r.editedAt?.toISOString() ?? null,
  };
}

export async function getClockStatus(staffId: number): Promise<{ isClockedIn: boolean; clockInTime: string | null }> {
  const [openRecord] = await db.select().from(clockRecordsTable)
    .where(and(eq(clockRecordsTable.staffId, staffId), sql`${clockRecordsTable.clockOut} IS NULL`))
    .orderBy(desc(clockRecordsTable.clockIn))
    .limit(1);

  return {
    isClockedIn: !!openRecord,
    clockInTime: openRecord?.clockIn?.toISOString() ?? null,
  };
}

export async function listClockRecordsForStaff(staffId: number, weeks: number): Promise<ClockRecordDTO[]> {
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - weeks * 7);

  const records = await db.select().from(clockRecordsTable)
    .where(and(
      eq(clockRecordsTable.staffId, staffId),
      sql`${clockRecordsTable.clockIn} >= ${cutoff}`
    ))
    .orderBy(desc(clockRecordsTable.clockIn));

  return records.map(toDTO);
}

export async function clockIn(staffId: number): Promise<ClockRecordDTO> {
  // Close any open clock record
  await db.update(clockRecordsTable)
    .set({ clockOut: new Date() })
    .where(and(eq(clockRecordsTable.staffId, staffId), sql`${clockRecordsTable.clockOut} IS NULL`));

  const [record] = await db.insert(clockRecordsTable).values({
    staffId,
    clockIn: new Date(),
  }).returning();

  return toDTO(record);
}

export async function clockOut(staffId: number): Promise<ClockRecordDTO | null> {
  const [record] = await db.update(clockRecordsTable)
    .set({ clockOut: new Date() })
    .where(and(eq(clockRecordsTable.staffId, staffId), sql`${clockRecordsTable.clockOut} IS NULL`))
    .returning();

  return record ? toDTO(record) : null;
}

export async function getWeeklyHours(staffId: number): Promise<WeeklyHoursDTO> {
  const now = new Date();

  // Current week (Mon-Sun)
  const startOfWeek = new Date(now);
  startOfWeek.setDate(now.getDate() - now.getDay() + 1);
  startOfWeek.setHours(0, 0, 0, 0);

  const weekRecords = await db.select().from(clockRecordsTable)
    .where(and(
      eq(clockRecordsTable.staffId, staffId),
      sql`${clockRecordsTable.clockIn} >= ${startOfWeek}`
    ));

  let currentWeekHours = 0;
  const dailyMap: Record<string, number> = {};

  for (const r of weekRecords) {
    const clockOutTime = r.clockOut ?? new Date();
    const hours = (clockOutTime.getTime() - r.clockIn.getTime()) / 1000 / 60 / 60;
    currentWeekHours += hours;
    const dayKey = r.clockIn.toISOString().slice(0, 10);
    dailyMap[dayKey] = (dailyMap[dayKey] ?? 0) + hours;
  }

  // Build daily breakdown for current week
  const dailyBreakdown = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(startOfWeek);
    d.setDate(startOfWeek.getDate() + i);
    const key = d.toISOString().slice(0, 10);
    dailyBreakdown.push({
      date: key,
      hours: Math.round((dailyMap[key] ?? 0) * 100) / 100,
    });
  }

  // Previous 4 weeks
  const previousWeeks = [];
  for (let w = 1; w <= 4; w++) {
    const weekStart = new Date(startOfWeek);
    weekStart.setDate(weekStart.getDate() - w * 7);
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekEnd.getDate() + 7);

    const recs = await db.select().from(clockRecordsTable)
      .where(and(
        eq(clockRecordsTable.staffId, staffId),
        sql`${clockRecordsTable.clockIn} >= ${weekStart} AND ${clockRecordsTable.clockIn} < ${weekEnd}`
      ));

    let totalHours = 0;
    for (const r of recs) {
      if (r.clockOut) {
        totalHours += (r.clockOut.getTime() - r.clockIn.getTime()) / 1000 / 60 / 60;
      }
    }

    previousWeeks.push({
      weekStart: weekStart.toISOString().slice(0, 10),
      totalHours: Math.round(totalHours * 100) / 100,
    });
  }

  return {
    currentWeekHours: Math.round(currentWeekHours * 100) / 100,
    dailyBreakdown,
    previousWeeks,
  };
}

// Total minutes worked over a date range (defaults to the last 7 days), including in-progress time.
export async function getHoursSummary(staffId: number, startDate?: string, endDate?: string): Promise<{ totalMinutes: number }> {
  let records;

  if (startDate && endDate) {
    const start = new Date(startDate + "T00:00:00");
    const end = new Date(endDate + "T23:59:59");
    records = await db.select().from(clockRecordsTable)
      .where(and(
        eq(clockRecordsTable.staffId, staffId),
        sql`${clockRecordsTable.clockIn} >= ${start} AND ${clockRecordsTable.clockIn} <= ${end}`
      ));
  } else {
    const start = new Date();
    start.setDate(start.getDate() - 7);
    records = await db.select().from(clockRecordsTable)
      .where(and(eq(clockRecordsTable.staffId, staffId), sql`${clockRecordsTable.clockIn} >= ${start}`));
  }

  let totalMinutes = 0;
  for (const r of records) {
    if (r.clockOut) {
      totalMinutes += Math.round((r.clockOut.getTime() - r.clockIn.getTime()) / 60000);
    } else {
      // Count in-progress time
      totalMinutes += Math.round((new Date().getTime() - r.clockIn.getTime()) / 60000);
    }
  }

  return { totalMinutes };
}

// All staff clock records for a specific date (admin view)
export async function listClockRecordsForDate(date: string): Promise<ClockRecordWithStaffNameDTO[]> {
  const start = new Date(date + "T00:00:00");
  const end = new Date(date + "T23:59:59");

  const records = await db.select({ record: clockRecordsTable, staff: staffTable })
    .from(clockRecordsTable)
    .leftJoin(staffTable, eq(clockRecordsTable.staffId, staffTable.id))
    .where(sql`${clockRecordsTable.clockIn} >= ${start} AND ${clockRecordsTable.clockIn} <= ${end}`)
    .orderBy(desc(clockRecordsTable.clockIn));

  return records.map(({ record: r, staff: s }) => ({
    id: r.id,
    staffId: r.staffId,
    staffName: s ? `${s.firstName} ${s.lastName}` : "Unknown",
    clockIn: r.clockIn.toISOString(),
    clockOut: r.clockOut?.toISOString() ?? null,
  }));
}

export async function updateClockRecord(id: number, input: {
  clockIn: string;
  clockOut?: string | null;
  editedById: number;
}): Promise<ClockRecordDTO | null> {
  const [original] = await db.select().from(clockRecordsTable).where(eq(clockRecordsTable.id, id));
  if (!original) return null;

  const now = new Date();
  const newClockIn = new Date(input.clockIn);
  const newClockOut = input.clockOut ? new Date(input.clockOut) : null;

  await db.insert(auditLogTable).values({
    staffId: input.editedById,
    action: "edit_clock_record",
    entityType: "clock_records",
    entityId: id,
    oldValue: JSON.stringify({ clockIn: original.clockIn, clockOut: original.clockOut }),
    newValue: JSON.stringify({ clockIn: newClockIn, clockOut: newClockOut }),
  });

  const [record] = await db.update(clockRecordsTable)
    .set({
      clockIn: newClockIn,
      clockOut: newClockOut,
      editedBy: input.editedById,
      editedAt: now,
      originalClockIn: original.originalClockIn ?? original.clockIn,
      originalClockOut: original.originalClockOut ?? original.clockOut,
    })
    .where(eq(clockRecordsTable.id, id))
    .returning();

  return toDTO(record);
}
