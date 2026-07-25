import type { Request, Response } from "express";
import { CreateStudentBody } from "./students.schemas";
import { listStudents, createStudent, getStudentDetail, assignBillingPlan } from "./students.service";

export async function getStudents(req: Request, res: Response): Promise<void> {
  const classroomId = req.query.classroom_id ? Number(req.query.classroom_id) : undefined;
  const status = req.query.status as string | undefined;

  res.json(await listStudents({ classroomId, status }));
}

export async function postStudent(req: Request, res: Response): Promise<void> {
  const parsed = CreateStudentBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  res.status(201).json(await createStudent(parsed.data));
}

export async function getStudent(req: Request, res: Response): Promise<void> {
  const id = parseInt(Array.isArray(req.params.id) ? req.params.id[0] : req.params.id, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const student = await getStudentDetail(id);
  if (!student) { res.status(404).json({ error: "Student not found" }); return; }
  res.json(student);
}

export async function postStudentBillingPlan(req: Request, res: Response): Promise<void> {
  const studentId = parseInt(Array.isArray(req.params.id) ? req.params.id[0] : req.params.id, 10);
  if (isNaN(studentId)) { res.status(400).json({ error: "Invalid id" }); return; }

  const { billingPlanId } = req.body;
  if (!billingPlanId || isNaN(Number(billingPlanId))) {
    res.status(400).json({ error: "billingPlanId is required" }); return;
  }

  const assignment = await assignBillingPlan(studentId, Number(billingPlanId));
  if (!assignment) { res.status(404).json({ error: "Billing plan not found" }); return; }
  res.status(201).json(assignment);
}
