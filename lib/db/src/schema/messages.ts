import { pgTable, serial, integer, text, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const messagesTable = pgTable("messages", {
  id: serial("id").primaryKey(),
  senderId: integer("sender_id").notNull(),
  senderType: text("sender_type").notNull(), // staff | parent
  recipientId: integer("recipient_id").notNull(),
  recipientType: text("recipient_type").notNull(), // staff | parent
  content: text("content").notNull(),
  sentAt: timestamp("sent_at", { withTimezone: true }).notNull().defaultNow(),
  readAt: timestamp("read_at", { withTimezone: true }),
});

export const announcementsTable = pgTable("announcements", {
  id: serial("id").primaryKey(),
  staffId: integer("staff_id").notNull(),
  target: text("target").notNull(), // all_families | classroom | all_staff
  classroomId: integer("classroom_id"),
  content: text("content").notNull(),
  sentAt: timestamp("sent_at", { withTimezone: true }).notNull().defaultNow(),
});

export type Message = typeof messagesTable.$inferSelect;
export type Announcement = typeof announcementsTable.$inferSelect;
