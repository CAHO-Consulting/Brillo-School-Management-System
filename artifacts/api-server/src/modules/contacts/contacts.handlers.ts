import type { Request, Response } from "express";
import { getStaffContactsForParent, getClassroomContacts } from "./contacts.service";

export async function getParentStaffContacts(req: Request, res: Response): Promise<void> {
  const parentId = parseInt(Array.isArray(req.params.parentId) ? req.params.parentId[0] : req.params.parentId, 10);
  if (isNaN(parentId)) { res.status(400).json({ error: "Invalid parentId" }); return; }

  res.json(await getStaffContactsForParent(parentId));
}

export async function getClassroomContactsHandler(req: Request, res: Response): Promise<void> {
  const classroomId = parseInt(Array.isArray(req.params.classroomId) ? req.params.classroomId[0] : req.params.classroomId, 10);
  if (isNaN(classroomId)) { res.status(400).json({ error: "Invalid classroomId" }); return; }

  res.json(await getClassroomContacts(classroomId));
}
