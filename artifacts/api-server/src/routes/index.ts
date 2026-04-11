import { Router, type IRouter } from "express";
import healthRouter from "./health";
import seedRouter from "./seed";
import classroomsRouter from "./classrooms";
import studentsRouter from "./students";
import activityRouter from "./activity";
import attendanceRouter from "./attendance";
import staffRouter from "./staff";
import billingRouter from "./billing";
import messagesRouter from "./messages";
import conversationsRouter from "./conversations";
import documentsRouter from "./documents";
import dashboardRouter from "./dashboard";
import schoolRouter from "./school";

const router: IRouter = Router();

router.use(healthRouter);
router.use(seedRouter);
router.use(classroomsRouter);
router.use(studentsRouter);
router.use(activityRouter);
router.use(attendanceRouter);
router.use(staffRouter);
router.use(billingRouter);
router.use(messagesRouter);
router.use(conversationsRouter);
router.use(documentsRouter);
router.use(dashboardRouter);
router.use(schoolRouter);

export default router;
