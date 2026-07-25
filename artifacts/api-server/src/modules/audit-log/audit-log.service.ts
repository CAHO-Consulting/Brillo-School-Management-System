import { db, auditLogTable, staffTable } from "@workspace/db";
import { eq, sql } from "drizzle-orm";

export interface AuditLogEntryDTO {
  id: number;
  staffId: number | null;
  staffName: string;
  action: string;
  entityType: string;
  entityId: number;
  oldValue: string | null;
  newValue: string | null;
  createdAt: string;
}

export async function listAuditLog(): Promise<AuditLogEntryDTO[]> {
  const logs = await db.select({ log: auditLogTable, staff: staffTable })
    .from(auditLogTable)
    .leftJoin(staffTable, eq(auditLogTable.staffId, staffTable.id))
    .orderBy(sql`${auditLogTable.createdAt} DESC`)
    .limit(100);

  return logs.map(({ log, staff }) => ({
    id: log.id,
    staffId: log.staffId,
    staffName: staff ? `${staff.firstName} ${staff.lastName}` : "Unknown",
    action: log.action,
    entityType: log.entityType,
    entityId: log.entityId,
    oldValue: log.oldValue ?? null,
    newValue: log.newValue ?? null,
    createdAt: log.createdAt.toISOString(),
  }));
}
