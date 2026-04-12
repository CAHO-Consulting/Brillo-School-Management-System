import { pgTable, serial, integer, text, timestamp, primaryKey } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const messagesTable = pgTable("messages", {
  id: serial("id").primaryKey(),
  tenantId: integer("tenant_id").notNull().default(1),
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
  tenantId: integer("tenant_id").notNull().default(1),
  staffId: integer("staff_id").notNull(),
  target: text("target").notNull(), // all_families | classroom | all_staff
  classroomId: integer("classroom_id"),
  content: text("content").notNull(),
  sentAt: timestamp("sent_at", { withTimezone: true }).notNull().defaultNow(),
});

// ── Group conversations (staff group ↔ all parents of a student) ─────
// staffGroup: 'teacher' = teacher/elevated_teacher thread
//             'admin'   = administrator/super_admin thread

export const conversationsTable = pgTable("conversations", {
  id: serial("id").primaryKey(),
  tenantId: integer("tenant_id").notNull().default(1),
  studentId: integer("student_id"), // null for staff-to-staff threads
  staffGroup: text("staff_group").notNull().default("teacher"), // 'teacher' | 'admin' | 'staff_direct' | 'staff_admin'
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  lastMessageAt: timestamp("last_message_at", { withTimezone: true }).notNull().defaultNow(),
});

export const conversationParticipantsTable = pgTable(
  "conversation_participants",
  {
    conversationId: integer("conversation_id").notNull(),
    participantId: integer("participant_id").notNull(),
    participantType: text("participant_type").notNull(), // staff | parent
    lastReadAt: timestamp("last_read_at", { withTimezone: true }),
    tenantId: integer("tenant_id").notNull().default(1),
  },
  (t) => [primaryKey({ columns: [t.conversationId, t.participantId, t.participantType] })],
);

export const conversationMessagesTable = pgTable("conversation_messages", {
  id: serial("id").primaryKey(),
  tenantId: integer("tenant_id").notNull().default(1),
  conversationId: integer("conversation_id").notNull(),
  senderId: integer("sender_id").notNull(),
  senderType: text("sender_type").notNull(), // staff | parent
  content: text("content").notNull(),
  sentAt: timestamp("sent_at", { withTimezone: true }).notNull().defaultNow(),
});

export type Message = typeof messagesTable.$inferSelect;
export type Announcement = typeof announcementsTable.$inferSelect;
export type Conversation = typeof conversationsTable.$inferSelect;
export type ConversationParticipant = typeof conversationParticipantsTable.$inferSelect;
export type ConversationMessage = typeof conversationMessagesTable.$inferSelect;
