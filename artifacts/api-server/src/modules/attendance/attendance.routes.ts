import { Router, type IRouter } from "express";
import {
  postCheckIn,
  postCheckOut,
  postAbsence,
  getClassroomAttendance,
  getStudentAttendance,
  getTodayAttendance,
} from "./attendance.handlers";

const router: IRouter = Router();

router.post("/attendance/check-in", postCheckIn);
router.post("/attendance/checkin", postCheckIn); // legacy alias

router.post("/attendance/check-out", postCheckOut);
router.post("/attendance/checkout", postCheckOut); // legacy alias

router.post("/attendance/absence", postAbsence);
router.get("/attendance/classroom/:classroomId", getClassroomAttendance);
router.get("/attendance/student/:studentId", getStudentAttendance);
router.get("/attendance/today", getTodayAttendance);

export default router;
