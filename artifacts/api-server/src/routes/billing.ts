import { Router, type IRouter } from "express";
import { db, billingPlansTable, feePlansTable, invoicesTable, invoiceLineItemsTable, studentsTable, studentParentsTable, studentBillingPlansTable } from "@workspace/db";
import { eq, and, sql, or } from "drizzle-orm";
import { CreateBillingPlanBody, CreateFeePlanBody, UpdateInvoiceBody } from "@workspace/api-zod";
import { z } from "zod";

const AdditionalLineItemSchema = z.object({
  description: z.string().min(1),
  amountCents: z.number().int().min(1),
  lineType: z.enum(["fee", "other"]).default("other"),
});

const ExtendedCreateInvoiceBody = z.object({
  studentId: z.number().int(),
  billingPlanId: z.number().int(),
  dueDate: z.string().min(1),
  additionalLineItems: z.array(AdditionalLineItemSchema).optional().default([]),
});

const router: IRouter = Router();

router.get("/billing-plans", async (_req, res): Promise<void> => {
  const plans = await db.select().from(billingPlansTable);
  res.json(plans.map(p => ({
    id: p.id,
    name: p.name,
    rateCents: p.rateCents,
    cycle: p.cycle,
  })));
});

router.post("/billing-plans", async (req, res): Promise<void> => {
  const parsed = CreateBillingPlanBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const schoolResult = await db.execute(sql`SELECT id FROM schools LIMIT 1`);
  const schoolId = Number((schoolResult.rows[0] as any)?.id ?? 1);

  const [plan] = await db.insert(billingPlansTable).values({
    schoolId,
    name: parsed.data.name,
    rateCents: parsed.data.rateCents,
    cycle: parsed.data.cycle,
  }).returning();

  res.status(201).json({ id: plan.id, name: plan.name, rateCents: plan.rateCents, cycle: plan.cycle });
});

router.patch("/billing-plans/:id", async (req, res): Promise<void> => {
  const id = Number(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const parsed = CreateBillingPlanBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const [plan] = await db.update(billingPlansTable)
    .set({ name: parsed.data.name, rateCents: parsed.data.rateCents, cycle: parsed.data.cycle })
    .where(eq(billingPlansTable.id, id))
    .returning();

  if (!plan) { res.status(404).json({ error: "Not found" }); return; }
  res.json({ id: plan.id, name: plan.name, rateCents: plan.rateCents, cycle: plan.cycle });
});

router.get("/fee-plans", async (_req, res): Promise<void> => {
  const plans = await db.select().from(feePlansTable);
  res.json(plans.map(p => ({
    id: p.id,
    name: p.name,
    amountCents: p.amountCents,
    feeType: p.feeType,
    recurrenceCycle: p.recurrenceCycle ?? null,
  })));
});

router.post("/fee-plans", async (req, res): Promise<void> => {
  const parsed = CreateFeePlanBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const schoolResult = await db.execute(sql`SELECT id FROM schools LIMIT 1`);
  const schoolId = Number((schoolResult.rows[0] as any)?.id ?? 1);

  const [plan] = await db.insert(feePlansTable).values({
    schoolId,
    name: parsed.data.name,
    amountCents: parsed.data.amountCents,
    feeType: parsed.data.feeType,
    recurrenceCycle: parsed.data.recurrenceCycle ?? null,
  }).returning();

  res.status(201).json({
    id: plan.id,
    name: plan.name,
    amountCents: plan.amountCents,
    feeType: plan.feeType,
    recurrenceCycle: plan.recurrenceCycle ?? null,
  });
});

router.get("/invoices", async (req, res): Promise<void> => {
  const status = req.query.status as string | undefined;
  const studentId = req.query.studentId ? Number(req.query.studentId) : req.query.student_id ? Number(req.query.student_id) : undefined;
  const parentId = req.query.parentId ? Number(req.query.parentId) : undefined;

  let invoices = await db.select({
    invoice: invoicesTable,
    student: studentsTable,
  })
    .from(invoicesTable)
    .leftJoin(studentsTable, eq(invoicesTable.studentId, studentsTable.id))
    .orderBy(sql`${invoicesTable.issuedDate} DESC`);

  if (status && status !== "all") {
    invoices = invoices.filter(({ invoice }) => invoice.status === status);
  }
  if (studentId) {
    invoices = invoices.filter(({ invoice }) => invoice.studentId === studentId);
  }
  if (parentId) {
    const studentLinks = await db.select({ studentId: studentParentsTable.studentId })
      .from(studentParentsTable)
      .where(eq(studentParentsTable.parentId, parentId));
    const studentIds = studentLinks.map(r => r.studentId);
    if (studentIds.length > 0) {
      invoices = invoices.filter(({ invoice }) => studentIds.includes(invoice.studentId));
    } else {
      invoices = [];
    }
  }

  res.json(invoices.map(({ invoice, student }) => ({
    id: invoice.id,
    studentId: invoice.studentId,
    studentName: student ? `${student.firstName} ${student.lastName}` : "Unknown",
    billingPlanId: invoice.billingPlanId ?? null,
    issuedDate: invoice.issuedDate,
    dueDate: invoice.dueDate,
    status: invoice.status,
    totalCents: invoice.totalCents,
    paymentReference: invoice.paymentReference ?? null,
  })));
});

router.get("/students/:id/invoices", async (req, res): Promise<void> => {
  const studentId = parseInt(Array.isArray(req.params.id) ? req.params.id[0] : req.params.id, 10);
  if (isNaN(studentId)) { res.status(400).json({ error: "Invalid id" }); return; }

  const [student] = await db.select().from(studentsTable).where(eq(studentsTable.id, studentId));
  const invoices = await db.select().from(invoicesTable)
    .where(eq(invoicesTable.studentId, studentId))
    .orderBy(sql`${invoicesTable.issuedDate} DESC`);

  res.json(invoices.map(inv => ({
    id: inv.id,
    studentId: inv.studentId,
    studentName: student ? `${student.firstName} ${student.lastName}` : "Unknown",
    billingPlanId: inv.billingPlanId ?? null,
    issuedDate: inv.issuedDate,
    dueDate: inv.dueDate,
    status: inv.status,
    totalCents: inv.totalCents,
    paymentReference: inv.paymentReference ?? null,
  })));
});

router.post("/invoices", async (req, res): Promise<void> => {
  const parsed = ExtendedCreateInvoiceBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const [plan] = await db.select().from(billingPlansTable).where(eq(billingPlansTable.id, parsed.data.billingPlanId));
  if (!plan) { res.status(404).json({ error: "Billing plan not found" }); return; }

  const schoolResult = await db.execute(sql`SELECT payment_reference FROM schools LIMIT 1`);
  const paymentRef = (schoolResult.rows[0] as any)?.payment_reference ?? null;

  const additionalCents = (parsed.data.additionalLineItems ?? []).reduce((s, li) => s + li.amountCents, 0);
  const totalCents = plan.rateCents + additionalCents;

  const [invoice] = await db.insert(invoicesTable).values({
    studentId: parsed.data.studentId,
    billingPlanId: parsed.data.billingPlanId,
    issuedDate: new Date().toISOString().slice(0, 10),
    dueDate: parsed.data.dueDate,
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

  // Insert any additional line items
  if (parsed.data.additionalLineItems && parsed.data.additionalLineItems.length > 0) {
    await db.insert(invoiceLineItemsTable).values(
      parsed.data.additionalLineItems.map((li) => ({
        invoiceId: invoice.id,
        description: li.description,
        amountCents: li.amountCents,
        lineType: li.lineType ?? "other",
      }))
    );
  }

  const [student] = await db.select().from(studentsTable).where(eq(studentsTable.id, parsed.data.studentId));

  res.status(201).json({
    id: invoice.id,
    studentId: invoice.studentId,
    studentName: student ? `${student.firstName} ${student.lastName}` : "Unknown",
    billingPlanId: invoice.billingPlanId ?? null,
    issuedDate: invoice.issuedDate,
    dueDate: invoice.dueDate,
    status: invoice.status,
    totalCents: invoice.totalCents,
    paymentReference: invoice.paymentReference ?? null,
  });
});

// Billing plan summary for a parent — one entry per child
router.get("/parents/:parentId/billing-summary", async (req, res): Promise<void> => {
  const parentId = parseInt(req.params.parentId, 10);
  if (isNaN(parentId)) { res.status(400).json({ error: "Invalid parentId" }); return; }

  const studentLinks = await db.select({ studentId: studentParentsTable.studentId })
    .from(studentParentsTable)
    .where(eq(studentParentsTable.parentId, parentId));

  if (studentLinks.length === 0) { res.json([]); return; }

  const results = await Promise.all(studentLinks.map(async ({ studentId }) => {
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

  res.json(results.filter(Boolean));
});

const PatchInvoiceBody = z.object({
  status:               z.string().optional(),
  dueDate:              z.string().optional(),
  additionalLineItems:  z.array(AdditionalLineItemSchema).optional(),
});

router.patch("/invoices/:id", async (req, res): Promise<void> => {
  const id = parseInt(Array.isArray(req.params.id) ? req.params.id[0] : req.params.id, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const parsed = PatchInvoiceBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  // Build the column update object
  const updateFields: Record<string, any> = {};
  if (parsed.data.status   != null) updateFields.status  = parsed.data.status;
  if (parsed.data.dueDate  != null) updateFields.dueDate = parsed.data.dueDate;

  // If line items are being replaced, recalculate total
  if (parsed.data.additionalLineItems !== undefined) {
    // Find the tuition line to keep its amount
    const existingLines = await db.select().from(invoiceLineItemsTable).where(eq(invoiceLineItemsTable.invoiceId, id));
    const tuitionLine   = existingLines.find((l) => l.lineType === "tuition");
    const tuitionCents  = tuitionLine?.amountCents ?? 0;
    const additionalCents = (parsed.data.additionalLineItems ?? []).reduce((s, li) => s + li.amountCents, 0);
    updateFields.totalCents = tuitionCents + additionalCents;

    // Replace non-tuition line items
    await db.delete(invoiceLineItemsTable)
      .where(and(eq(invoiceLineItemsTable.invoiceId, id), sql`${invoiceLineItemsTable.lineType} != 'tuition'`));

    if (parsed.data.additionalLineItems.length > 0) {
      await db.insert(invoiceLineItemsTable).values(
        parsed.data.additionalLineItems.map((li) => ({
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

  if (!invoice) { res.status(404).json({ error: "Invoice not found" }); return; }

  const [student] = await db.select().from(studentsTable).where(eq(studentsTable.id, invoice.studentId));

  res.json({
    id: invoice.id,
    studentId: invoice.studentId,
    studentName: student ? `${student.firstName} ${student.lastName}` : "Unknown",
    billingPlanId: invoice.billingPlanId ?? null,
    issuedDate: invoice.issuedDate,
    dueDate: invoice.dueDate,
    status: invoice.status,
    totalCents: invoice.totalCents,
    paymentReference: invoice.paymentReference ?? null,
  });
});

router.get("/invoices/:id/line-items", async (req, res): Promise<void> => {
  const id = parseInt(Array.isArray(req.params.id) ? req.params.id[0] : req.params.id, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const items = await db.select().from(invoiceLineItemsTable).where(eq(invoiceLineItemsTable.invoiceId, id));

  res.json(items.map(item => ({
    id: item.id,
    invoiceId: item.invoiceId,
    description: item.description,
    amountCents: item.amountCents,
    lineType: item.lineType,
  })));
});

export default router;
