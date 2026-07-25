import { Router, type IRouter } from "express";
import {
  getThreads,
  postMessage,
  getThread,
  postAnnouncement,
  getAnnouncements,
} from "./messaging.handlers";

const router: IRouter = Router();

router.get("/messages/:userId", getThreads);
router.post("/messages", postMessage);
router.get("/messages/thread/:userId/:recipientId", getThread);

router.post("/announcements", postAnnouncement);
router.get("/announcements", getAnnouncements);

export default router;
