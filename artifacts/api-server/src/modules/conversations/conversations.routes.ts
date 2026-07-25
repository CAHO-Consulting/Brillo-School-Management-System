import { Router, type IRouter } from "express";
import {
  getConversations,
  postConversation,
  getConversationMessagesHandler,
  postConversationMessageHandler,
  patchConversationRead,
} from "./conversations.handlers";

const router: IRouter = Router();

router.get("/conversations", getConversations);
router.post("/conversations", postConversation);
router.get("/conversations/:id/messages", getConversationMessagesHandler);
router.post("/conversations/:id/messages", postConversationMessageHandler);
router.patch("/conversations/:id/read", patchConversationRead);

export default router;
