import type { Request, Response } from "express";
import { getDashboardSummary } from "./dashboard.service";

export async function getDashboard(_req: Request, res: Response): Promise<void> {
  res.json(await getDashboardSummary());
}
