import { pgTable, serial, text, boolean, integer, timestamp, varchar } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const parentsTable = pgTable("parents", {
  id: serial("id").primaryKey(),
  tenantId: varchar("tenant_id", { length: 36 }).notNull().default("c2dda4e1-3e2e-4e61-af02-b8fe272f0b29"),
  firstName: text("first_name").notNull(),
  lastName: text("last_name").notNull(),
  email: text("email").notNull(),
  phone: text("phone").notNull(),
  notificationPush: boolean("notification_push").notNull().default(true),
  notificationSms: boolean("notification_sms").notNull().default(true),
  notificationEmail: boolean("notification_email").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const studentParentsTable = pgTable("student_parents", {
  id: serial("id").primaryKey(),
  tenantId: varchar("tenant_id", { length: 36 }).notNull().default("c2dda4e1-3e2e-4e61-af02-b8fe272f0b29"),
  studentId: integer("student_id").notNull(),
  parentId: integer("parent_id").notNull(),
  relationship: text("relationship").notNull(),
});

export const authorizedPickupsTable = pgTable("authorized_pickups", {
  id: serial("id").primaryKey(),
  tenantId: varchar("tenant_id", { length: 36 }).notNull().default("c2dda4e1-3e2e-4e61-af02-b8fe272f0b29"),
  studentId: integer("student_id").notNull(),
  name: text("name").notNull(),
  relationship: text("relationship").notNull(),
  idFileName: text("id_file_name"),
});

export const insertParentSchema = createInsertSchema(parentsTable).omit({ id: true, createdAt: true });
export type InsertParent = z.infer<typeof insertParentSchema>;
export type Parent = typeof parentsTable.$inferSelect;
export type StudentParent = typeof studentParentsTable.$inferSelect;
export type AuthorizedPickup = typeof authorizedPickupsTable.$inferSelect;
