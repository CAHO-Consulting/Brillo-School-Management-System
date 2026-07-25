import { Router, type IRouter } from "express";
import {
  getActivityForStudent,
  getActivityFeed,
  getActivityForClassroom,
  postActivity,
} from "./activity-posts.handlers";

const router: IRouter = Router();

router.get("/students/:id/activity", getActivityForStudent);
router.get("/activity", getActivityFeed);
router.get("/activity/classroom/:classroomId", getActivityForClassroom);
router.post("/activity", postActivity);
router.post("/activity-posts", postActivity); // legacy alias

export default router;
