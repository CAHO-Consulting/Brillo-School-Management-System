import type { Request, Response } from "express";
import {
  listTodayLogsForStudent,
  listTodayLogsForClassroom,
  createInfantLog,
} from "./infant-logs.service";

export async function getTodayLogsForStudent(req: Request, res: Response): Promise<void> {
  const studentId = parseInt(Array.isArray(req.params.studentId) ? req.params.studentId[0] : req.params.studentId, 10);
  if (isNaN(studentId)) { res.status(400).json({ error: "Invalid studentId" }); return; }

  res.json(await listTodayLogsForStudent(studentId));
}

// Legacy alias: /students/:id/infant-logs
export async function getTodayLogsForStudentLegacy(req: Request, res: Response): Promise<void> {
  const studentId = parseInt(Array.isArray(req.params.id) ? req.params.id[0] : req.params.id, 10);
  if (isNaN(studentId)) { res.status(400).json({ error: "Invalid id" }); return; }

  res.json(await listTodayLogsForStudent(studentId));
}

export async function getTodayLogsForClassroom(req: Request, res: Response): Promise<void> {
  const classroomId = parseInt(Array.isArray(req.params.classroomId) ? req.params.classroomId[0] : req.params.classroomId, 10);
  if (isNaN(classroomId)) { res.status(400).json({ error: "Invalid classroomId" }); return; }

  res.json(await listTodayLogsForClassroom(classroomId));
}

export async function postInfantLog(req: Request, res: Response): Promise<void> {
  const { studentId, staffId, logType, feedAmount, feedType, diaperType, napDurationMinutes, notes, mood } = req.body;
  if (!studentId || !staffId || !logType) {
    res.status(400).json({ error: "studentId, staffId, logType required" });
    return;
  }

  const result = await createInfantLog({
    studentId, staffId, logType, feedAmount, feedType, diaperType, napDurationMinutes, notes, mood,
  });
  res.status(201).json(result);
}
