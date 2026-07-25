import type { Request, Response } from "express";
import { z } from "zod";
import { CreateBillingPlanBody, CreateFeePlanBody } from "../../lib/schemas";
import {
  listBillingPlans,
  createBillingPlan,
  updateBillingPlan,
  listFeePlans,
  createFeePlan,
  listInvoices,
  listInvoicesForStudent,
  createInvoice,
  updateInvoice,
  listInvoiceLineItems,
  getBillingSummaryForParent,
} from "./billing.service";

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

const PatchInvoiceBody = z.object({
  status: z.string().optional(),
  dueDate: z.string().optional(),
  additionalLineItems: z.array(AdditionalLineItemSchema).optional(),
});

export async function getBillingPlans(_req: Request, res: Response): Promise<void> {
  res.json(await listBillingPlans());
}

export async function postBillingPlan(req: Request, res: Response): Promise<void> {
  const parsed = CreateBillingPlanBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  res.status(201).json(await createBillingPlan(parsed.data));
}

export async function patchBillingPlan(req: Request, res: Response): Promise<void> {
  const id = Number(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const parsed = CreateBillingPlanBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const plan = await updateBillingPlan(id, parsed.data);
  if (!plan) { res.status(404).json({ error: "Not found" }); return; }
  res.json(plan);
}

export async function getFeePlans(_req: Request, res: Response): Promise<void> {
  res.json(await listFeePlans());
}

export async function postFeePlan(req: Request, res: Response): Promise<void> {
  const parsed = CreateFeePlanBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  res.status(201).json(await createFeePlan(parsed.data));
}

export async function getInvoices(req: Request, res: Response): Promise<void> {
  const status = req.query.status as string | undefined;
  const studentId = req.query.studentId ? Number(req.query.studentId) : req.query.student_id ? Number(req.query.student_id) : undefined;
  const parentId = req.query.parentId ? Number(req.query.parentId) : undefined;

  res.json(await listInvoices({ status, studentId, parentId }));
}

export async function getStudentInvoices(req: Request, res: Response): Promise<void> {
  const studentId = parseInt(Array.isArray(req.params.id) ? req.params.id[0] : req.params.id, 10);
  if (isNaN(studentId)) { res.status(400).json({ error: "Invalid id" }); return; }

  res.json(await listInvoicesForStudent(studentId));
}

export async function postInvoice(req: Request, res: Response): Promise<void> {
  const parsed = ExtendedCreateInvoiceBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const invoice = await createInvoice(parsed.data);
  if (!invoice) { res.status(404).json({ error: "Billing plan not found" }); return; }
  res.status(201).json(invoice);
}

export async function getParentBillingSummary(req: Request, res: Response): Promise<void> {
  const parentId = parseInt(Array.isArray(req.params.parentId) ? req.params.parentId[0] : req.params.parentId, 10);
  if (isNaN(parentId)) { res.status(400).json({ error: "Invalid parentId" }); return; }

  res.json(await getBillingSummaryForParent(parentId));
}

export async function patchInvoice(req: Request, res: Response): Promise<void> {
  const id = parseInt(Array.isArray(req.params.id) ? req.params.id[0] : req.params.id, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const parsed = PatchInvoiceBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const invoice = await updateInvoice(id, parsed.data);
  if (!invoice) { res.status(404).json({ error: "Invoice not found" }); return; }
  res.json(invoice);
}

export async function getInvoiceLineItems(req: Request, res: Response): Promise<void> {
  const id = parseInt(Array.isArray(req.params.id) ? req.params.id[0] : req.params.id, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  res.json(await listInvoiceLineItems(id));
}
