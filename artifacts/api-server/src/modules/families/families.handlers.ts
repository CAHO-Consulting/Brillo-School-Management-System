import type { Request, Response } from "express";
import { listStudentsWithParents, listFamilies, listStudentsForParent } from "./families.service";

export async function getAdminStudents(_req: Request, res: Response): Promise<void> {
  res.json(await listStudentsWithParents());
}

export async function getAdminFamilies(_req: Request, res: Response): Promise<void> {
  res.json(await listFamilies());
}

export async function getParentStudents(req: Request, res: Response): Promise<void> {
  const parentId = parseInt(Array.isArray(req.params.id) ? req.params.id[0] : req.params.id, 10);
  if (isNaN(parentId)) { res.status(400).json({ error: "Invalid id" }); return; }

  res.json(await listStudentsForParent(parentId));
}
