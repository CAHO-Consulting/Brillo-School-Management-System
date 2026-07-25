import type { Request, Response } from "express";
import { CreateStaffBody } from "../../lib/schemas";
import { listStaff, createStaff, getStaffById, updateStaffRole, VALID_STAFF_ROLES } from "./staff.service";

export async function getStaff(_req: Request, res: Response): Promise<void> {
  res.json(await listStaff());
}

export async function postStaff(req: Request, res: Response): Promise<void> {
  const parsed = CreateStaffBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  res.status(201).json(await createStaff(parsed.data));
}

export async function getStaffMember(req: Request, res: Response): Promise<void> {
  const id = parseInt(Array.isArray(req.params.id) ? req.params.id[0] : req.params.id, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const staff = await getStaffById(id);
  if (!staff) { res.status(404).json({ error: "Staff not found" }); return; }
  res.json(staff);
}

export async function patchStaffRole(req: Request, res: Response): Promise<void> {
  const id = parseInt(Array.isArray(req.params.id) ? req.params.id[0] : req.params.id, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const { role } = req.body;
  if (!role || !VALID_STAFF_ROLES.includes(role)) {
    res.status(400).json({ error: "Invalid role. Must be one of: " + VALID_STAFF_ROLES.join(", ") });
    return;
  }

  const updated = await updateStaffRole(id, role);
  if (!updated) { res.status(404).json({ error: "Staff not found" }); return; }
  res.json(updated);
}
