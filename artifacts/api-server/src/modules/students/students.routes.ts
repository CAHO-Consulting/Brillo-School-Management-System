import { Router, type IRouter } from "express";
import { getStudents, postStudent, getStudent, postStudentBillingPlan } from "./students.handlers";

const router: IRouter = Router();

router.get("/students", getStudents);
router.post("/students", postStudent);
router.get("/students/:id", getStudent);
router.post("/students/:id/billing-plan", postStudentBillingPlan);

export default router;
