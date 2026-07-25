import type { Request, Response } from "express";
import {
  listConversationsForUser,
  createOrFindConversation,
  getConversationMessages,
  postConversationMessage,
  markConversationRead,
} from "./conversations.service";

export async function getConversations(req: Request, res: Response): Promise<void> {
  const userId = parseInt(req.query.userId as string, 10);
  const userType = req.query.userType as string;
  if (isNaN(userId) || !userType) {
    res.status(400).json({ error: "userId and userType required" });
    return;
  }

  res.json(await listConversationsForUser(userId, userType));
}

export async function postConversation(req: Request, res: Response): Promise<void> {
  const result = await createOrFindConversation(req.body);

  if (!result.ok) {
    res.status(result.status).json({ error: result.error });
    return;
  }

  res.status(result.existing ? 200 : 201).json({ id: result.id, existing: result.existing });
}

export async function getConversationMessagesHandler(req: Request, res: Response): Promise<void> {
  const convId = parseInt(Array.isArray(req.params.id) ? req.params.id[0] : req.params.id, 10);
  if (isNaN(convId)) { res.status(400).json({ error: "Invalid id" }); return; }

  res.json(await getConversationMessages(convId));
}

export async function postConversationMessageHandler(req: Request, res: Response): Promise<void> {
  const convId = parseInt(Array.isArray(req.params.id) ? req.params.id[0] : req.params.id, 10);
  if (isNaN(convId)) { res.status(400).json({ error: "Invalid id" }); return; }

  const { senderId, senderType, content } = req.body;
  if (!senderId || !senderType || !content) {
    res.status(400).json({ error: "senderId, senderType, content required" });
    return;
  }

  const result = await postConversationMessage(convId, senderId, senderType, content);
  if (!result.ok) {
    res.status(result.status).json({ error: result.error });
    return;
  }

  res.status(201).json(result.message);
}

export async function patchConversationRead(req: Request, res: Response): Promise<void> {
  const convId = parseInt(Array.isArray(req.params.id) ? req.params.id[0] : req.params.id, 10);
  if (isNaN(convId)) { res.status(400).json({ error: "Invalid id" }); return; }

  const userId = parseInt(req.query.userId as string, 10);
  const userType = req.query.userType as string;
  if (isNaN(userId) || !userType) {
    res.status(400).json({ error: "userId and userType required" });
    return;
  }

  await markConversationRead(convId, userId, userType);
  res.json({ ok: true });
}
