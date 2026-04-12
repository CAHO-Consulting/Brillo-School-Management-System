import { Router, type IRouter } from "express";
import { db, staffTable, classroomsTable, clockRecordsTable, auditLogTable } from "@workspace/db";
import { eq, and, sql, desc } from "drizzle-orm";
import { CreateStaffBody, UpdateClockRecordBody } from "@workspace/api-zod";

const router: IRouter = Router();

async function getClockStatus(staffId: number) {
  const [openRecord] = await db.select().from(clockRecordsTable)
    .where(and(eq(clockRecordsTable.staffId, staffId), sql`${clockRecordsTable.clockOut} IS NULL`))
    .orderBy(desc(clockRecordsTable.clockIn))
    .limit(1);

  return {
    isClockedIn: !!openRecord,
    clockInTime: openRecord?.clockIn?.toISOString() ?? null,
  };
}

router.get("/staff", async (req, res): Promise<void> => {
  const members = await db.select({
    staff: staffTable,
    classroom: classroomsTable,
  })
    .from(staffTable)
    .leftJoin(classroomsTable, eq(staffTable.classroomId, classroomsTable.id));

  const result = await Promise.all(members.map(async ({ staff, classroom }) => {
    const { isClockedIn, clockInTime } = await getClockStatus(staff.id);
    return {
      id: staff.id,
      firstName: staff.firstName,
      lastName: staff.lastName,
      email: staff.email,
      phone: staff.phone,
      role: staff.role,
      classroomId: staff.classroomId ?? null,
      classroomName: classroom?.name ?? null,
      startDate: staff.startDate,
      isClockedIn,
      clockInTime,
    };
  }));

  res.json(result);
});

router.post("/staff", async (req, res): Promise<void> => {
  const parsed = CreateStaffBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const schoolResult = await db.execute(sql`SELECT id FROM schools LIMIT 1`);
  const schoolId = Number((schoolResult.rows[0] as any)?.id ?? 1);

  const [staff] = await db.insert(staffTable).values({
    schoolId,
    classroomId: parsed.data.classroomId ?? null,
    firstName: parsed.data.firstName,
    lastName: parsed.data.lastName,
    email: parsed.data.email,
    phone: parsed.data.phone,
    role: parsed.data.role,
    startDate: parsed.data.startDate,
  }).returning();

  const [classroom] = staff.classroomId
    ? await db.select().from(classroomsTable).where(eq(classroomsTable.id, staff.classroomId))
    : [null];

  res.status(201).json({
    id: staff.id,
    firstName: staff.firstName,
    lastName: staff.lastName,
    email: staff.email,
    phone: staff.phone,
    role: staff.role,
    classroomId: staff.classroomId ?? null,
    classroomName: classroom?.name ?? null,
    startDate: staff.startDate,
    isClockedIn: false,
    clockInTime: null,
  });
});

router.get("/staff/:id/clock-records", async (req, res): Promise<void> => {
  const id = parseInt(Array.isArray(req.params.id) ? req.params.id[0] : req.params.id, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const weeks = req.query.weeks ? Number(req.query.weeks) : 4;
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - weeks * 7);

  const records = await db.select().from(clockRecordsTable)
    .where(and(
      eq(clockRecordsTable.staffId, id),
      sql`${clockRecordsTable.clockIn} >= ${cutoff}`
    ))
    .orderBy(desc(clockRecordsTable.clockIn));

  res.json(records.map(r => ({
    id: r.id,
    staffId: r.staffId,
    clockIn: r.clockIn.toISOString(),
    clockOut: r.clockOut?.toISOString() ?? null,
    totalHours: r.clockOut
      ? Math.round((r.clockOut.getTime() - r.clockIn.getTime()) / 1000 / 60 / 60 * 100) / 100
      : null,
    editedBy: r.editedBy ?? null,
    editedAt: r.editedAt?.toISOString() ?? null,
  })));
});

router.post("/staff/:id/clock-in", async (req, res): Promise<void> => {
  const id = parseInt(Array.isArray(req.params.id) ? req.params.id[0] : req.params.id, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  // Close any open clock record
  await db.update(clockRecordsTable)
    .set({ clockOut: new Date() })
    .where(and(eq(clockRecordsTable.staffId, id), sql`${clockRecordsTable.clockOut} IS NULL`));

  const [record] = await db.insert(clockRecordsTable).values({
    staffId: id,
    clockIn: new Date(),
  }).returning();

  res.json({
    id: record.id,
    staffId: record.staffId,
    clockIn: record.clockIn.toISOString(),
    clockOut: null,
    totalHours: null,
    editedBy: null,
    editedAt: null,
  });
});

router.post("/staff/:id/clock-out", async (req, res): Promise<void> => {
  const id = parseInt(Array.isArray(req.params.id) ? req.params.id[0] : req.params.id, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const [record] = await db.update(clockRecordsTable)
    .set({ clockOut: new Date() })
    .where(and(eq(clockRecordsTable.staffId, id), sql`${clockRecordsTable.clockOut} IS NULL`))
    .returning();

  if (!record) {
    res.status(404).json({ error: "No active clock-in found" });
    return;
  }

  const totalHours = record.clockOut
    ? Math.round((record.clockOut.getTime() - record.clockIn.getTime()) / 1000 / 60 / 60 * 100) / 100
    : null;

  res.json({
    id: record.id,
    staffId: record.staffId,
    clockIn: record.clockIn.toISOString(),
    clockOut: record.clockOut?.toISOString() ?? null,
    totalHours,
    editedBy: null,
    editedAt: null,
  });
});

router.get("/staff/:id/hours", async (req, res): Promise<void> => {
  const id = parseInt(Array.isArray(req.params.id) ? req.params.id[0] : req.params.id, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const now = new Date();

  // Current week (Mon-Sun)
  const startOfWeek = new Date(now);
  startOfWeek.setDate(now.getDate() - now.getDay() + 1);
  startOfWeek.setHours(0, 0, 0, 0);

  const weekRecords = await db.select().from(clockRecordsTable)
    .where(and(
      eq(clockRecordsTable.staffId, id),
      sql`${clockRecordsTable.clockIn} >= ${startOfWeek}`
    ));

  let currentWeekHours = 0;
  const dailyMap: Record<string, number> = {};

  for (const r of weekRecords) {
    const clockOut = r.clockOut ?? new Date();
    const hours = (clockOut.getTime() - r.clockIn.getTime()) / 1000 / 60 / 60;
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
        eq(clockRecordsTable.staffId, id),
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

  res.json({
    currentWeekHours: Math.round(currentWeekHours * 100) / 100,
    dailyBreakdown,
    previousWeeks,
  });
});

// Hours summary for a date range (used by clock page)
router.get("/staff/:id/hours-summary", async (req, res): Promise<void> => {
  const id = parseInt(Array.isArray(req.params.id) ? req.params.id[0] : req.params.id, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const startDate = req.query.startDate as string;
  const endDate = req.query.endDate as string;

  let records;

  if (startDate && endDate) {
    const start = new Date(startDate + "T00:00:00");
    const end = new Date(endDate + "T23:59:59");
    records = await db.select().from(clockRecordsTable)
      .where(and(
        eq(clockRecordsTable.staffId, id),
        sql`${clockRecordsTable.clockIn} >= ${start} AND ${clockRecordsTable.clockIn} <= ${end}`
      ));
  } else {
    const start = new Date();
    start.setDate(start.getDate() - 7);
    records = await db.select().from(clockRecordsTable)
      .where(and(eq(clockRecordsTable.staffId, id), sql`${clockRecordsTable.clockIn} >= ${start}`));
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

  res.json({ totalMinutes });
});

// All staff clock records for a specific date (admin view)
router.get("/staff/clock-records", async (req, res): Promise<void> => {
  const date = (req.query.date as string) ?? new Date().toISOString().slice(0, 10);
  const start = new Date(date + "T00:00:00");
  const end = new Date(date + "T23:59:59");

  const records = await db.select({
    record: clockRecordsTable,
    staff: staffTable,
  })
    .from(clockRecordsTable)
    .leftJoin(staffTable, eq(clockRecordsTable.staffId, staffTable.id))
    .where(sql`${clockRecordsTable.clockIn} >= ${start} AND ${clockRecordsTable.clockIn} <= ${end}`)
    .orderBy(desc(clockRecordsTable.clockIn));

  res.json(records.map(({ record: r, staff: s }) => ({
    id: r.id,
    staffId: r.staffId,
    staffName: s ? `${s.firstName} ${s.lastName}` : "Unknown",
    clockIn: r.clockIn.toISOString(),
    clockOut: r.clockOut?.toISOString() ?? null,
  })));
});

router.get("/staff/:id", async (req, res): Promise<void> => {
  const id = parseInt(Array.isArray(req.params.id) ? req.params.id[0] : req.params.id, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const [result] = await db.select({ staff: staffTable, classroom: classroomsTable })
    .from(staffTable)
    .leftJoin(classroomsTable, eq(staffTable.classroomId, classroomsTable.id))
    .where(eq(staffTable.id, id));

  if (!result) { res.status(404).json({ error: "Staff not found" }); return; }

  const { isClockedIn, clockInTime } = await getClockStatus(id);

  res.json({
    id: result.staff.id,
    firstName: result.staff.firstName,
    lastName: result.staff.lastName,
    email: result.staff.email,
    phone: result.staff.phone,
    role: result.staff.role,
    classroomId: result.staff.classroomId ?? null,
    classroomName: result.classroom?.name ?? null,
    startDate: result.staff.startDate,
    isClockedIn,
    clockInTime,
  });
});

router.patch("/staff/:id/role", async (req, res): Promise<void> => {
  const id = parseInt(Array.isArray(req.params.id) ? req.params.id[0] : req.params.id, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const { role } = req.body;
  const validRoles = ["teacher", "elevated_teacher", "administrator", "super_admin"];
  if (!role || !validRoles.includes(role)) {
    res.status(400).json({ error: "Invalid role. Must be one of: " + validRoles.join(", ") }); return;
  }

  const [updated] = await db.update(staffTable)
    .set({ role })
    .where(eq(staffTable.id, id))
    .returning();

  if (!updated) { res.status(404).json({ error: "Staff not found" }); return; }

  res.json({ id: updated.id, role: updated.role });
});

router.patch("/clock-records/:id", async (req, res): Promise<void> => {
  const id = parseInt(Array.isArray(req.params.id) ? req.params.id[0] : req.params.id, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const parsed = UpdateClockRecordBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const [original] = await db.select().from(clockRecordsTable).where(eq(clockRecordsTable.id, id));
  if (!original) { res.status(404).json({ error: "Clock record not found" }); return; }

  const now = new Date();
  const newClockIn = new Date(parsed.data.clockIn);
  const newClockOut = parsed.data.clockOut ? new Date(parsed.data.clockOut) : null;

  // Audit log
  await db.insert(auditLogTable).values({
    staffId: parsed.data.editedById,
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
      editedBy: parsed.data.editedById,
      editedAt: now,
      originalClockIn: original.originalClockIn ?? original.clockIn,
      originalClockOut: original.originalClockOut ?? original.clockOut,
    })
    .where(eq(clockRecordsTable.id, id))
    .returning();

  const totalHours = record.clockOut
    ? Math.round((record.clockOut.getTime() - record.clockIn.getTime()) / 1000 / 60 / 60 * 100) / 100
    : null;

  res.json({
    id: record.id,
    staffId: record.staffId,
    clockIn: record.clockIn.toISOString(),
    clockOut: record.clockOut?.toISOString() ?? null,
    totalHours,
    editedBy: record.editedBy ?? null,
    editedAt: record.editedAt?.toISOString() ?? null,
  });
});

export default router;
