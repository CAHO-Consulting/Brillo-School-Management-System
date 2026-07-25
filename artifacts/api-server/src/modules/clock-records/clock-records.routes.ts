import { Router, type IRouter } from "express";
import {
  getStaffClockRecords,
  postClockIn,
  postClockOut,
  getStaffWeeklyHours,
  getStaffHoursSummary,
  getClockRecordsForDate,
  patchClockRecord,
} from "./clock-records.handlers";

const router: IRouter = Router();

router.get("/staff/:id/clock-records", getStaffClockRecords);
router.post("/staff/:id/clock-in", postClockIn);
router.post("/staff/:id/clock-out", postClockOut);
router.get("/staff/:id/hours", getStaffWeeklyHours);
router.get("/staff/:id/hours-summary", getStaffHoursSummary);

// Must be registered before the staff module's GET /staff/:id — otherwise
// "clock-records" would be swallowed as an :id param by that generic route.
router.get("/staff/clock-records", getClockRecordsForDate);

router.patch("/clock-records/:id", patchClockRecord);

export default router;
