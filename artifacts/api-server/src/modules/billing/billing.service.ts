import { db, billingPlansTable, feePlansTable, invoicesTable, invoiceLineItemsTable, studentsTable, studentParentsTable, studentBillingPlansTable } from "@workspace/db";
import { eq, and, sql, or } from "drizzle-orm";

export interface BillingPlanDTO {
  id: number;
  name: string;
  rateCents: number;
  cycle: string;
}

export interface FeePlanDTO {
  id: number;
  name: string;
  amountCents: number;
  feeType: string;
  recurrenceCycle: string | null;
}

export interface InvoiceLineItemInput {
  description: string;
  amountCents: number;
  lineType: "fee" | "other";
}

export interface InvoiceDTO {
  id: number;
  studentId: number;
  studentName: string;
  billingPlanId: number | null;
  issuedDate: string;
  dueDate: string;
  status: string;
  totalCents: number;
  paymentReference: string | null;
}

export interface LineItemDTO {
  id: number;
  invoiceId: number;
  description: string;
  amountCents: number;
  lineType: string;
}

export interface BillingSummaryDTO {
  studentId: number;
  studentName: string;
  plan: { id: number; name: string; rateCents: number; cycle: string } | null;
  nextDueDate: string | null;
  nextDueCents: number | null;
  nextDueStatus: string | null;
}

async function getDefaultSchoolId(): Promise<number> {
  const result = await db.execute(sql`SELECT id FROM schools LIMIT 1`);
  return Number((result.rows[0] as any)?.id ?? 1);
}

function toInvoiceDTO(
  invoice: typeof invoicesTable.$inferSelect,
  student: typeof studentsTable.$inferSelect | null,
): InvoiceDTO {
  return {
    id: invoice.id,
    studentId: invoice.studentId,
    studentName: student ? `${student.firstName} ${student.lastName}` : "Unknown",
    billingPlanId: invoice.billingPlanId ?? null,
    issuedDate: invoice.issuedDate,
    dueDate: invoice.dueDate,
    status: invoice.status,
    totalCents: invoice.totalCents,
    paymentReference: invoice.paymentReference ?? null,
  };
}

export async function listBillingPlans(): Promise<BillingPlanDTO[]> {
  const plans = await db.select().from(billingPlansTable);
  return plans.map((p) => ({ id: p.id, name: p.name, rateCents: p.rateCents, cycle: p.cycle }));
}

export async function createBillingPlan(input: { name: string; rateCents: number; cycle: string }): Promise<BillingPlanDTO> {
  const schoolId = await getDefaultSchoolId();
  const [plan] = await db.insert(billingPlansTable).values({
    schoolId,
    name: input.name,
    rateCents: input.rateCents,
    cycle: input.cycle,
  }).returning();

  return { id: plan.id, name: plan.name, rateCents: plan.rateCents, cycle: plan.cycle };
}

export async function updateBillingPlan(
  id: number,
  input: { name: string; rateCents: number; cycle: string },
): Promise<BillingPlanDTO | null> {
  const [plan] = await db.update(billingPlansTable)
    .set({ name: input.name, rateCents: input.rateCents, cycle: input.cycle })
    .where(eq(billingPlansTable.id, id))
    .returning();

  if (!plan) return null;
  return { id: plan.id, name: plan.name, rateCents: plan.rateCents, cycle: plan.cycle };
}

export async function listFeePlans(): Promise<FeePlanDTO[]> {
  const plans = await db.select().from(feePlansTable);
  return plans.map((p) => ({
    id: p.id,
    name: p.name,
    amountCents: p.amountCents,
    feeType: p.feeType,
    recurrenceCycle: p.recurrenceCycle ?? null,
  }));
}

export async function createFeePlan(input: {
  name: string;
  amountCents: number;
  feeType: string;
  recurrenceCycle?: string | null;
}): Promise<FeePlanDTO> {
  const schoolId = await getDefaultSchoolId();
  const [plan] = await db.insert(feePlansTable).values({
    schoolId,
    name: input.name,
    amountCents: input.amountCents,
    feeType: input.feeType,
    recurrenceCycle: input.recurrenceCycle ?? null,
  }).returning();

  return {
    id: plan.id,
    name: plan.name,
    amountCents: plan.amountCents,
    feeType: plan.feeType,
    recurrenceCycle: plan.recurrenceCycle ?? null,
  };
}

export async function listInvoices(filters: {
  status?: string;
  studentId?: number;
  parentId?: number;
}): Promise<InvoiceDTO[]> {
  let invoices = await db.select({ invoice: invoicesTable, student: studentsTable })
    .from(invoicesTable)
    .leftJoin(studentsTable, eq(invoicesTable.studentId, studentsTable.id))
    .orderBy(sql`${invoicesTable.issuedDate} DESC`);

  if (filters.status && filters.status !== "all") {
    invoices = invoices.filter(({ invoice }) => invoice.status === filters.status);
  }
  if (filters.studentId) {
    invoices = invoices.filter(({ invoice }) => invoice.studentId === filters.studentId);
  }
  if (filters.parentId) {
    const studentLinks = await db.select({ studentId: studentParentsTable.studentId })
      .from(studentParentsTable)
      .where(eq(studentParentsTable.parentId, filters.parentId));
    const studentIds = studentLinks.map((r) => r.studentId);
    invoices = studentIds.length > 0
      ? invoices.filter(({ invoice }) => studentIds.includes(invoice.studentId))
      : [];
  }

  return invoices.map(({ invoice, student }) => toInvoiceDTO(invoice, student));
}

export async function listInvoicesForStudent(studentId: number): Promise<InvoiceDTO[]> {
  const [student] = await db.select().from(studentsTable).where(eq(studentsTable.id, studentId));
  const invoices = await db.select().from(invoicesTable)
    .where(eq(invoicesTable.studentId, studentId))
    .orderBy(sql`${invoicesTable.issuedDate} DESC`);

  return invoices.map((inv) => toInvoiceDTO(inv, student ?? null));
}

export async function createInvoice(input: {
  studentId: number;
  billingPlanId: number;
  dueDate: string;
  additionalLineItems: InvoiceLineItemInput[];
}): Promise<InvoiceDTO | null> {
  const [plan] = await db.select().from(billingPlansTable).where(eq(billingPlansTable.id, input.billingPlanId));
  if (!plan) return null;

  const schoolResult = await db.execute(sql`SELECT payment_reference FROM schools LIMIT 1`);
  const paymentRef = (schoolResult.rows[0] as any)?.payment_reference ?? null;

  const additionalCents = input.additionalLineItems.reduce((s, li) => s + li.amountCents, 0);
  const totalCents = plan.rateCents + additionalCents;

  const [invoice] = await db.insert(invoicesTable).values({
    studentId: input.studentId,
    billingPlanId: input.billingPlanId,
    issuedDate: new Date().toISOString().slice(0, 10),
    dueDate: input.dueDate,
    status: "due",
    totalCents,
    paymentReference: paymentRef,
  }).returning();

  // Always insert the tuition line first
  await db.insert(invoiceLineItemsTable).values({
    invoiceId: invoice.id,
    description: `${plan.name} Tuition`,
    amountCents: plan.rateCents,
    lineType: "tuition",
  });

  if (input.additionalLineItems.length > 0) {
    await db.insert(invoiceLineItemsTable).values(
      input.additionalLineItems.map((li) => ({
        invoiceId: invoice.id,
        description: li.description,
        amountCents: li.amountCents,
        lineType: li.lineType ?? "other",
      }))
    );
  }

  const [student] = await db.select().from(studentsTable).where(eq(studentsTable.id, input.studentId));
  return toInvoiceDTO(invoice, student ?? null);
}

export async function updateInvoice(
  id: number,
  input: { status?: string; dueDate?: string; additionalLineItems?: InvoiceLineItemInput[] },
): Promise<InvoiceDTO | null> {
  const updateFields: Record<string, any> = {};
  if (input.status != null) updateFields.status = input.status;
  if (input.dueDate != null) updateFields.dueDate = input.dueDate;

  // If line items are being replaced, recalculate total
  if (input.additionalLineItems !== undefined) {
    const existingLines = await db.select().from(invoiceLineItemsTable).where(eq(invoiceLineItemsTable.invoiceId, id));
    const tuitionLine = existingLines.find((l) => l.lineType === "tuition");
    const tuitionCents = tuitionLine?.amountCents ?? 0;
    const additionalCents = input.additionalLineItems.reduce((s, li) => s + li.amountCents, 0);
    updateFields.totalCents = tuitionCents + additionalCents;

    // Replace non-tuition line items
    await db.delete(invoiceLineItemsTable)
      .where(and(eq(invoiceLineItemsTable.invoiceId, id), sql`${invoiceLineItemsTable.lineType} != 'tuition'`));

    if (input.additionalLineItems.length > 0) {
      await db.insert(invoiceLineItemsTable).values(
        input.additionalLineItems.map((li) => ({
          invoiceId: id,
          description: li.description,
          amountCents: li.amountCents,
          lineType: li.lineType ?? "other",
        }))
      );
    }
  }

  const [invoice] = await db.update(invoicesTable)
    .set(updateFields)
    .where(eq(invoicesTable.id, id))
    .returning();

  if (!invoice) return null;

  const [student] = await db.select().from(studentsTable).where(eq(studentsTable.id, invoice.studentId));
  return toInvoiceDTO(invoice, student ?? null);
}

export async function listInvoiceLineItems(invoiceId: number): Promise<LineItemDTO[]> {
  const items = await db.select().from(invoiceLineItemsTable).where(eq(invoiceLineItemsTable.invoiceId, invoiceId));
  return items.map((item) => ({
    id: item.id,
    invoiceId: item.invoiceId,
    description: item.description,
    amountCents: item.amountCents,
    lineType: item.lineType,
  }));
}

// Billing plan summary for a parent — one entry per child
export async function getBillingSummaryForParent(parentId: number): Promise<BillingSummaryDTO[]> {
  const studentLinks = await db.select({ studentId: studentParentsTable.studentId })
    .from(studentParentsTable)
    .where(eq(studentParentsTable.parentId, parentId));

  if (studentLinks.length === 0) return [];

  const results = await Promise.all(studentLinks.map(async ({ studentId }): Promise<BillingSummaryDTO | null> => {
    const [student] = await db.select().from(studentsTable).where(eq(studentsTable.id, studentId));
    if (!student) return null;

    // Latest assigned billing plan — use snapshotted values (decoupled from template)
    const [planLink] = await db.select({ sbp: studentBillingPlansTable, plan: billingPlansTable })
      .from(studentBillingPlansTable)
      .innerJoin(billingPlansTable, eq(studentBillingPlansTable.billingPlanId, billingPlansTable.id))
      .where(eq(studentBillingPlansTable.studentId, studentId))
      .orderBy(sql`${studentBillingPlansTable.assignedDate} DESC`)
      .limit(1);

    // Next upcoming invoice (due or overdue, earliest due date)
    const upcoming = await db.select().from(invoicesTable)
      .where(and(
        eq(invoicesTable.studentId, studentId),
        or(eq(invoicesTable.status, "due"), eq(invoicesTable.status, "overdue"))
      ))
      .orderBy(sql`${invoicesTable.dueDate} ASC`)
      .limit(1);

    const nextInvoice = upcoming[0] ?? null;

    return {
      studentId: student.id,
      studentName: `${student.firstName} ${student.lastName}`,
      plan: planLink ? {
        id: planLink.sbp.billingPlanId,
        name: planLink.sbp.snapshotName ?? planLink.plan.name,
        rateCents: planLink.sbp.snapshotRateCents ?? planLink.plan.rateCents,
        cycle: planLink.sbp.snapshotCycle ?? planLink.plan.cycle,
      } : null,
      nextDueDate: nextInvoice?.dueDate ?? null,
      nextDueCents: nextInvoice?.totalCents ?? null,
      nextDueStatus: nextInvoice?.status ?? null,
    };
  }));

  return results.filter((r): r is BillingSummaryDTO => r !== null);
}
