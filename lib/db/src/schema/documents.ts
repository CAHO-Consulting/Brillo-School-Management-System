import { pgTable, serial, integer, text, timestamp, date } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const documentsTable = pgTable("documents", {
  id: serial("id").primaryKey(),
  tenantId: integer("tenant_id").notNull().default(1),
  studentId: integer("student_id").notNull(),
  uploadedById: integer("uploaded_by_id").notNull(),
  uploadedByType: text("uploaded_by_type").notNull(), // staff | parent
  fileName: text("file_name").notNull(),
  fileUrl: text("file_url"),
  documentType: text("document_type").notNull(),
  uploadDate: date("upload_date").notNull(),
  expirationDate: date("expiration_date"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const auditLogTable = pgTable("audit_log", {
  id: serial("id").primaryKey(),
  tenantId: integer("tenant_id").notNull().default(1),
  staffId: integer("staff_id").notNull(),
  action: text("action").notNull(),
  entityType: text("entity_type").notNull(),
  entityId: integer("entity_id").notNull(),
  oldValue: text("old_value"),
  newValue: text("new_value"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type Document = typeof documentsTable.$inferSelect;
export type AuditLogEntry = typeof auditLogTable.$inferSelect;
