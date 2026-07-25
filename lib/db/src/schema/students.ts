import { pgTable, serial, text, integer, boolean, date } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const studentsTable = pgTable("students", {
  id: serial("id").primaryKey(),
  tenantId: integer("tenant_id").notNull().default(1),
  schoolId: integer("school_id").notNull(),
  classroomId: integer("classroom_id").notNull(),
  firstName: text("first_name").notNull(),
  lastName: text("last_name").notNull(),
  dateOfBirth: date("date_of_birth").notNull(),
  enrollmentDate: date("enrollment_date").notNull(),
  subsidyFlag: boolean("subsidy_flag").notNull().default(false),
  status: text("status").notNull().default("active"), // active | withdrawn | archived
  withdrawalDate: date("withdrawal_date"),
});

export const insertStudentSchema = createInsertSchema(studentsTable).omit({ id: true });
export type InsertStudent = z.infer<typeof insertStudentSchema>;
export type Student = typeof studentsTable.$inferSelect;
