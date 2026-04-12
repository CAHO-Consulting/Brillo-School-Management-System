import { pgTable, serial, text, integer, varchar } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const classroomsTable = pgTable("classrooms", {
  id: serial("id").primaryKey(),
  tenantId: varchar("tenant_id", { length: 36 }).notNull().default("c2dda4e1-3e2e-4e61-af02-b8fe272f0b29"),
  schoolId: integer("school_id").notNull(),
  name: text("name").notNull(),
  minAgeMonths: integer("min_age_months").notNull(),
  maxAgeMonths: integer("max_age_months").notNull(),
  capacity: integer("capacity").notNull(),
});

export const insertClassroomSchema = createInsertSchema(classroomsTable).omit({ id: true });
export type InsertClassroom = z.infer<typeof insertClassroomSchema>;
export type Classroom = typeof classroomsTable.$inferSelect;
