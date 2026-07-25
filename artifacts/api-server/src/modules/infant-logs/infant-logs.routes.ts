import { Router, type IRouter } from "express";
import {
  getTodayLogsForStudent,
  getTodayLogsForStudentLegacy,
  getTodayLogsForClassroom,
  postInfantLog,
} from "./infant-logs.handlers";

const router: IRouter = Router();

router.get("/infant-logs/:studentId", getTodayLogsForStudent);
router.get("/students/:id/infant-logs", getTodayLogsForStudentLegacy); // legacy alias
router.get("/infant-logs/classroom/:classroomId", getTodayLogsForClassroom);
router.post("/infant-logs", postInfantLog);

export default router;
