import type { Request, Response } from "express";
import { AddStudentParentBody } from "../../lib/schemas";
import { listParents, addStudentParent, removeStudentParent, updateParentNotifications } from "./parents.service";

export async function getParents(_req: Request, res: Response): Promise<void> {
  res.json(await listParents());
}

export async function postStudentParent(req: Request, res: Response): Promise<void> {
  const studentId = parseInt(Array.isArray(req.params.id) ? req.params.id[0] : req.params.id, 10);
  if (isNaN(studentId)) { res.status(400).json({ error: "Invalid id" }); return; }

  const parsed = AddStudentParentBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  await addStudentParent(studentId, parsed.data);
  res.status(201).json({ message: "Parent added successfully" });
}

export async function deleteStudentParent(req: Request, res: Response): Promise<void> {
  const studentId = parseInt(Array.isArray(req.params.id) ? req.params.id[0] : req.params.id, 10);
  const parentId = parseInt(Array.isArray(req.params.parentId) ? req.params.parentId[0] : req.params.parentId, 10);
  if (isNaN(studentId) || isNaN(parentId)) { res.status(400).json({ error: "Invalid id" }); return; }

  await removeStudentParent(studentId, parentId);
  res.status(204).end();
}

export async function patchParentNotifications(req: Request, res: Response): Promise<void> {
  const parentId = parseInt(Array.isArray(req.params.parentId) ? req.params.parentId[0] : req.params.parentId, 10);
  if (isNaN(parentId)) { res.status(400).json({ error: "Invalid parentId" }); return; }

  const { notificationPush, notificationSms, notificationEmail } = req.body;
  const updates: Record<string, boolean> = {};
  if (typeof notificationPush === "boolean") updates.notificationPush = notificationPush;
  if (typeof notificationSms === "boolean") updates.notificationSms = notificationSms;
  if (typeof notificationEmail === "boolean") updates.notificationEmail = notificationEmail;

  if (Object.keys(updates).length === 0) { res.status(400).json({ error: "No valid fields" }); return; }

  const updated = await updateParentNotifications(parentId, updates);
  if (!updated) { res.status(404).json({ error: "Parent not found" }); return; }
  res.json(updated);
}
