import { pgTable, serial, integer, text, timestamp, varchar } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const activityPostsTable = pgTable("activity_posts", {
  id: serial("id").primaryKey(),
  tenantId: varchar("tenant_id", { length: 36 }).notNull().default("c2dda4e1-3e2e-4e61-af02-b8fe272f0b29"),
  staffId: integer("staff_id").notNull(),
  content: text("content").notNull(),
  photoUrl: text("photo_url"),
  photoExpiresAt: timestamp("photo_expires_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const activityPostStudentsTable = pgTable("activity_post_students", {
  id: serial("id").primaryKey(),
  tenantId: varchar("tenant_id", { length: 36 }).notNull().default("c2dda4e1-3e2e-4e61-af02-b8fe272f0b29"),
  activityPostId: integer("activity_post_id").notNull(),
  studentId: integer("student_id").notNull(),
});

export const infantLogsTable = pgTable("infant_logs", {
  id: serial("id").primaryKey(),
  tenantId: varchar("tenant_id", { length: 36 }).notNull().default("c2dda4e1-3e2e-4e61-af02-b8fe272f0b29"),
  studentId: integer("student_id").notNull(),
  staffId: integer("staff_id").notNull(),
  logType: text("log_type").notNull(), // feeding | diaper | nap | health_check
  loggedAt: timestamp("logged_at", { withTimezone: true }).notNull().defaultNow(),
  feedingType: text("feeding_type"), // breast_milk | formula | solids
  feedingAmountMl: integer("feeding_amount_ml"),
  diaperType: text("diaper_type"), // wet | bm | both
  napStart: timestamp("nap_start", { withTimezone: true }),
  napEnd: timestamp("nap_end", { withTimezone: true }),
  sleepPosition: text("sleep_position"), // back | side | stomach
  healthNote: text("health_note"),
});

export const insertActivityPostSchema = createInsertSchema(activityPostsTable).omit({ id: true, createdAt: true });
export type InsertActivityPost = z.infer<typeof insertActivityPostSchema>;
export type ActivityPost = typeof activityPostsTable.$inferSelect;
export type InfantLog = typeof infantLogsTable.$inferSelect;
