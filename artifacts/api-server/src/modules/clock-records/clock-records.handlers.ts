import type { Request, Response } from "express";
import { UpdateClockRecordBody } from "./clock-records.schemas";
import {
  listClockRecordsForStaff,
  clockIn,
  clockOut,
  getWeeklyHours,
  getHoursSummary,
  listClockRecordsForDate,
  updateClockRecord,
} from "./clock-records.service";

export async function getStaffClockRecords(req: Request, res: Response): Promise<void> {
  const id = parseInt(Array.isArray(req.params.id) ? req.params.id[0] : req.params.id, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const weeks = req.query.weeks ? Number(req.query.weeks) : 4;
  res.json(await listClockRecordsForStaff(id, weeks));
}

export async function postClockIn(req: Request, res: Response): Promise<void> {
  const id = parseInt(Array.isArray(req.params.id) ? req.params.id[0] : req.params.id, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  res.json(await clockIn(id));
}

export async function postClockOut(req: Request, res: Response): Promise<void> {
  const id = parseInt(Array.isArray(req.params.id) ? req.params.id[0] : req.params.id, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const record = await clockOut(id);
  if (!record) { res.status(404).json({ error: "No active clock-in found" }); return; }
  res.json(record);
}

export async function getStaffWeeklyHours(req: Request, res: Response): Promise<void> {
  const id = parseInt(Array.isArray(req.params.id) ? req.params.id[0] : req.params.id, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  res.json(await getWeeklyHours(id));
}

export async function getStaffHoursSummary(req: Request, res: Response): Promise<void> {
  const id = parseInt(Array.isArray(req.params.id) ? req.params.id[0] : req.params.id, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const startDate = req.query.startDate as string | undefined;
  const endDate = req.query.endDate as string | undefined;
  res.json(await getHoursSummary(id, startDate, endDate));
}

export async function getClockRecordsForDate(req: Request, res: Response): Promise<void> {
  const date = (req.query.date as string) ?? new Date().toISOString().slice(0, 10);
  res.json(await listClockRecordsForDate(date));
}

export async function patchClockRecord(req: Request, res: Response): Promise<void> {
  const id = parseInt(Array.isArray(req.params.id) ? req.params.id[0] : req.params.id, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const parsed = UpdateClockRecordBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const record = await updateClockRecord(id, parsed.data);
  if (!record) { res.status(404).json({ error: "Clock record not found" }); return; }
  res.json(record);
}
