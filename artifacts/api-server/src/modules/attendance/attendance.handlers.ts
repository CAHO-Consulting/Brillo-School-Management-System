import type { Request, Response } from "express";
import {
  checkInStudent,
  checkOutStudent,
  logAbsence,
  listClassroomAttendance,
  getStudentAttendanceStatus,
  listTodayAttendance,
} from "./attendance.service";

export async function postCheckIn(req: Request, res: Response): Promise<void> {
  const { studentId, dropOffPerson } = req.body;
  if (!studentId) { res.status(400).json({ error: "studentId required" }); return; }

  res.json(await checkInStudent(studentId, dropOffPerson ?? null));
}

export async function postCheckOut(req: Request, res: Response): Promise<void> {
  const { studentId, pickupPerson, pickupAuthorized } = req.body;
  if (!studentId) { res.status(400).json({ error: "studentId required" }); return; }

  const result = await checkOutStudent(studentId, pickupPerson ?? null, pickupAuthorized ?? false);
  if (!result) { res.status(404).json({ error: "No check-in record found for today" }); return; }
  res.json(result);
}

export async function postAbsence(req: Request, res: Response): Promise<void> {
  const { studentId, reason } = req.body;
  if (!studentId) { res.status(400).json({ error: "studentId required" }); return; }

  await logAbsence(studentId, reason);
  res.json({ message: "Absence logged" });
}

export async function getClassroomAttendance(req: Request, res: Response): Promise<void> {
  const classroomId = parseInt(Array.isArray(req.params.classroomId) ? req.params.classroomId[0] : req.params.classroomId, 10);
  if (isNaN(classroomId)) { res.status(400).json({ error: "Invalid classroomId" }); return; }
  const date = (req.query.date as string) ?? new Date().toISOString().slice(0, 10);

  res.json(await listClassroomAttendance(classroomId, date));
}

export async function getStudentAttendance(req: Request, res: Response): Promise<void> {
  const studentId = parseInt(Array.isArray(req.params.studentId) ? req.params.studentId[0] : req.params.studentId, 10);
  if (isNaN(studentId)) { res.status(400).json({ error: "Invalid studentId" }); return; }

  res.json(await getStudentAttendanceStatus(studentId));
}

export async function getTodayAttendance(_req: Request, res: Response): Promise<void> {
  res.json(await listTodayAttendance());
}
