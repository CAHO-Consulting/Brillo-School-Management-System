import type { Request, Response } from "express";
import { addAuthorizedPickup, removeAuthorizedPickup } from "./pickups.service";

export async function postAuthorizedPickup(req: Request, res: Response): Promise<void> {
  const studentId = parseInt(Array.isArray(req.params.id) ? req.params.id[0] : req.params.id, 10);
  if (isNaN(studentId)) { res.status(400).json({ error: "Invalid id" }); return; }

  const { name, relationship, idFileName } = req.body;
  if (!name?.trim() || !relationship?.trim()) {
    res.status(400).json({ error: "name and relationship are required" }); return;
  }
  if (!idFileName?.trim()) {
    res.status(400).json({ error: "idFileName is required" }); return;
  }

  const pickup = await addAuthorizedPickup(studentId, {
    name: name.trim(),
    relationship: relationship.trim(),
    idFileName: idFileName.trim(),
  });

  res.status(201).json(pickup);
}

export async function deleteAuthorizedPickup(req: Request, res: Response): Promise<void> {
  const id = parseInt(Array.isArray(req.params.id) ? req.params.id[0] : req.params.id, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const deleted = await removeAuthorizedPickup(id);
  if (!deleted) { res.status(404).json({ error: "Not found" }); return; }
  res.json({ success: true });
}
