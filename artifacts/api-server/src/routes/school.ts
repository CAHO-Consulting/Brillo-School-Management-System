import { Router, type IRouter } from "express";
import { db, schoolsTable, auditLogTable, staffTable } from "@workspace/db";
import { eq, sql } from "drizzle-orm";
import { UpdateSchoolSettingsBody } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/school/settings", async (_req, res): Promise<void> => {
  const [school] = await db.select().from(schoolsTable).limit(1 as any);
  if (!school) { res.status(404).json({ error: "School not found" }); return; }

  res.json({
    id: school.id,
    name: school.name,
    address: school.address,
    timezone: school.timezone,
    photoRetentionHours: school.photoRetentionHours,
    latePickupGraceMinutes: school.latePickupGraceMinutes,
    closingHour: school.closingHour,
    paymentReference: school.paymentReference ?? null,
  });
});

router.patch("/school/settings", async (req, res): Promise<void> => {
  const parsed = UpdateSchoolSettingsBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const updateData: any = {};
  if (parsed.data.name !== undefined) updateData.name = parsed.data.name;
  if (parsed.data.address !== undefined) updateData.address = parsed.data.address;
  if (parsed.data.timezone !== undefined) updateData.timezone = parsed.data.timezone;
  if (parsed.data.photoRetentionHours !== undefined) updateData.photoRetentionHours = parsed.data.photoRetentionHours;
  if (parsed.data.latePickupGraceMinutes !== undefined) updateData.latePickupGraceMinutes = parsed.data.latePickupGraceMinutes;
  if (parsed.data.closingHour !== undefined) updateData.closingHour = parsed.data.closingHour;
  if (parsed.data.paymentReference !== undefined) updateData.paymentReference = parsed.data.paymentReference ?? null;

  const [school] = await db.update(schoolsTable)
    .set(updateData)
    .returning();

  res.json({
    id: school.id,
    name: school.name,
    address: school.address,
    timezone: school.timezone,
    photoRetentionHours: school.photoRetentionHours,
    latePickupGraceMinutes: school.latePickupGraceMinutes,
    closingHour: school.closingHour,
    paymentReference: school.paymentReference ?? null,
  });
});

router.get("/audit-log", async (_req, res): Promise<void> => {
  const logs = await db.select({
    log: auditLogTable,
    staff: staffTable,
  })
    .from(auditLogTable)
    .leftJoin(staffTable, eq(auditLogTable.staffId, staffTable.id))
    .orderBy(sql`${auditLogTable.createdAt} DESC`)
    .limit(100);

  res.json(logs.map(({ log, staff }) => ({
    id: log.id,
    staffId: log.staffId,
    staffName: staff ? `${staff.firstName} ${staff.lastName}` : "Unknown",
    action: log.action,
    entityType: log.entityType,
    entityId: log.entityId,
    oldValue: log.oldValue ?? null,
    newValue: log.newValue ?? null,
    createdAt: log.createdAt.toISOString(),
  })));
});

export default router;
