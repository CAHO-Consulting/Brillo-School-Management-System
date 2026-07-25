import type { Request, Response } from "express";
import { UpdateSchoolSettingsBody } from "../../lib/schemas";
import { getSchoolSettings, updateSchoolSettings } from "./school.service";

export async function getSchoolSettingsHandler(_req: Request, res: Response): Promise<void> {
  const settings = await getSchoolSettings();
  if (!settings) { res.status(404).json({ error: "School not found" }); return; }
  res.json(settings);
}

export async function patchSchoolSettings(req: Request, res: Response): Promise<void> {
  const parsed = UpdateSchoolSettingsBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  res.json(await updateSchoolSettings(parsed.data));
}
