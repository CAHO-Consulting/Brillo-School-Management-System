import { pgTable, serial, integer, text, timestamp, date } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const billingPlansTable = pgTable("billing_plans", {
  id: serial("id").primaryKey(),
  tenantId: integer("tenant_id").notNull().default(1),
  schoolId: integer("school_id").notNull(),
  name: text("name").notNull(),
  rateCents: integer("rate_cents").notNull(),
  cycle: text("cycle").notNull(), // weekly | biweekly | monthly | every6months | annually
});

export const feePlansTable = pgTable("fee_plans", {
  id: serial("id").primaryKey(),
  tenantId: integer("tenant_id").notNull().default(1),
  schoolId: integer("school_id").notNull(),
  name: text("name").notNull(),
  amountCents: integer("amount_cents").notNull(),
  feeType: text("fee_type").notNull(), // one_time | recurring
  recurrenceCycle: text("recurrence_cycle"),
});

export const studentBillingPlansTable = pgTable("student_billing_plans", {
  id: serial("id").primaryKey(),
  tenantId: integer("tenant_id").notNull().default(1),
  studentId: integer("student_id").notNull(),
  billingPlanId: integer("billing_plan_id").notNull(),
  assignedDate: date("assigned_date").notNull(),
  endDate: date("end_date"),
  // Snapshot of template values at assignment time — decoupled from the template
  snapshotName: text("snapshot_name"),
  snapshotRateCents: integer("snapshot_rate_cents"),
  snapshotCycle: text("snapshot_cycle"),
});

export const invoicesTable = pgTable("invoices", {
  id: serial("id").primaryKey(),
  tenantId: integer("tenant_id").notNull().default(1),
  studentId: integer("student_id").notNull(),
  billingPlanId: integer("billing_plan_id"),
  issuedDate: date("issued_date").notNull(),
  dueDate: date("due_date").notNull(),
  status: text("status").notNull().default("due"), // draft | due | paid | overdue
  totalCents: integer("total_cents").notNull(),
  paymentReference: text("payment_reference"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const invoiceLineItemsTable = pgTable("invoice_line_items", {
  id: serial("id").primaryKey(),
  tenantId: integer("tenant_id").notNull().default(1),
  invoiceId: integer("invoice_id").notNull(),
  description: text("description").notNull(),
  amountCents: integer("amount_cents").notNull(),
  lineType: text("line_type").notNull(), // tuition | fee | adjustment
});

export type BillingPlan = typeof billingPlansTable.$inferSelect;
export type FeePlan = typeof feePlansTable.$inferSelect;
export type Invoice = typeof invoicesTable.$inferSelect;
export type InvoiceLineItem = typeof invoiceLineItemsTable.$inferSelect;
