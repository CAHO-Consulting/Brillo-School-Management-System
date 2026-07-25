import type { Request, Response } from "express";
import { SendMessageBody, SendAnnouncementBody } from "./messaging.schemas";
import {
  listThreadsForUser,
  sendMessage,
  getThreadMessages,
  createAnnouncement,
  listAnnouncements,
} from "./messaging.service";

export async function getThreads(req: Request, res: Response): Promise<void> {
  const userId = parseInt(Array.isArray(req.params.userId) ? req.params.userId[0] : req.params.userId, 10);
  if (isNaN(userId)) { res.status(400).json({ error: "Invalid userId" }); return; }

  const userType = req.query.userType as string;
  if (!userType) { res.status(400).json({ error: "userType required" }); return; }

  res.json(await listThreadsForUser(userId, userType));
}

export async function postMessage(req: Request, res: Response): Promise<void> {
  const parsed = SendMessageBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const result = await sendMessage(parsed.data);
  if (!result.ok) {
    const error = result.reason === "no_classroom"
      ? "Elevated teacher has no classroom assignment"
      : "You can only message parents of students in your classroom";
    res.status(403).json({ error });
    return;
  }

  res.status(201).json(result.message);
}

export async function getThread(req: Request, res: Response): Promise<void> {
  const userId = parseInt(Array.isArray(req.params.userId) ? req.params.userId[0] : req.params.userId, 10);
  const recipientId = parseInt(Array.isArray(req.params.recipientId) ? req.params.recipientId[0] : req.params.recipientId, 10);
  if (isNaN(userId) || isNaN(recipientId)) { res.status(400).json({ error: "Invalid ids" }); return; }

  const userType = req.query.userType as string;
  if (!userType) { res.status(400).json({ error: "userType required" }); return; }

  const otherType = (req.query.recipientType as string) || (userType === "staff" ? "parent" : "staff");

  res.json(await getThreadMessages(userId, userType, recipientId, otherType));
}

export async function postAnnouncement(req: Request, res: Response): Promise<void> {
  const parsed = SendAnnouncementBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  res.status(201).json(await createAnnouncement(parsed.data));
}

export async function getAnnouncements(_req: Request, res: Response): Promise<void> {
  res.json(await listAnnouncements());
}
