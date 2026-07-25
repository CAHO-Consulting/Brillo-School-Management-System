import type { Request, Response } from "express";
import {
  listActivityForStudent,
  listActivityFeed,
  listActivityForClassroom,
  createActivityPost,
} from "./activity-posts.service";

export async function getActivityForStudent(req: Request, res: Response): Promise<void> {
  const studentId = parseInt(Array.isArray(req.params.id) ? req.params.id[0] : req.params.id, 10);
  if (isNaN(studentId)) { res.status(400).json({ error: "Invalid id" }); return; }

  res.json(await listActivityForStudent(studentId));
}

// GET /api/activity — all recent activity, or filtered via ?studentId=
export async function getActivityFeed(req: Request, res: Response): Promise<void> {
  const studentIdParam = req.query.studentId ? parseInt(req.query.studentId as string, 10) : null;
  const studentId = studentIdParam !== null && !isNaN(studentIdParam) ? studentIdParam : null;

  res.json(await listActivityFeed(studentId));
}

export async function getActivityForClassroom(req: Request, res: Response): Promise<void> {
  const classroomId = parseInt(Array.isArray(req.params.classroomId) ? req.params.classroomId[0] : req.params.classroomId, 10);
  if (isNaN(classroomId)) { res.status(400).json({ error: "Invalid classroomId" }); return; }

  res.json(await listActivityForClassroom(classroomId));
}

export async function postActivity(req: Request, res: Response): Promise<void> {
  const { staffId, content, photoUrl, studentIds } = req.body;
  if (!staffId || !content) { res.status(400).json({ error: "staffId and content required" }); return; }

  const result = await createActivityPost({
    staffId,
    content,
    photoUrl: photoUrl ?? null,
    studentIds: Array.isArray(studentIds) ? studentIds : [],
  });
  res.status(201).json(result);
}
