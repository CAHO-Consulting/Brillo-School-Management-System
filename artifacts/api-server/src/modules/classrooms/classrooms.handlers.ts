import type { Request, Response } from "express";
import { listClassrooms } from "./classrooms.service";

export async function getClassrooms(_req: Request, res: Response): Promise<void> {
  res.json(await listClassrooms());
}
