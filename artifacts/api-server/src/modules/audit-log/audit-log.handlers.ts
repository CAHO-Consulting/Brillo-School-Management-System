import type { Request, Response } from "express";
import { listAuditLog } from "./audit-log.service";

export async function getAuditLog(_req: Request, res: Response): Promise<void> {
  res.json(await listAuditLog());
}
