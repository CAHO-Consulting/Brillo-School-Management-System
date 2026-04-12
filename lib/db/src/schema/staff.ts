import { pgTable, serial, text, integer, timestamp, date, varchar } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const staffTable = pgTable("staff", {
  id: serial("id").primaryKey(),
  tenantId: varchar("tenant_id", { length: 36 }).notNull().default("c2dda4e1-3e2e-4e61-af02-b8fe272f0b29"),
  schoolId: integer("school_id").notNull(),
  classroomId: integer("classroom_id"),
  firstName: text("first_name").notNull(),
  lastName: text("last_name").notNull(),
  email: text("email").notNull(),
  phone: text("phone").notNull(),
  role: text("role").notNull(), // teacher | elevated_teacher | administrator | super_admin
  startDate: date("start_date").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const clockRecordsTable = pgTable("clock_records", {
  id: serial("id").primaryKey(),
  tenantId: varchar("tenant_id", { length: 36 }).notNull().default("c2dda4e1-3e2e-4e61-af02-b8fe272f0b29"),
  staffId: integer("staff_id").notNull(),
  clockIn: timestamp("clock_in", { withTimezone: true }).notNull(),
  clockOut: timestamp("clock_out", { withTimezone: true }),
  editedBy: integer("edited_by"),
  editedAt: timestamp("edited_at", { withTimezone: true }),
  originalClockIn: timestamp("original_clock_in", { withTimezone: true }),
  originalClockOut: timestamp("original_clock_out", { withTimezone: true }),
});

export const insertStaffSchema = createInsertSchema(staffTable).omit({ id: true, createdAt: true });
export type InsertStaff = z.infer<typeof insertStaffSchema>;
export type StaffMember = typeof staffTable.$inferSelect;
export type ClockRecord = typeof clockRecordsTable.$inferSelect;
