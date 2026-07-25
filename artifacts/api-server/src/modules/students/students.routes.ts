import { Router, type IRouter } from "express";
import { getStudents, postStudent, getStudent, patchStudent, postWithdrawStudent, postStudentBillingPlan } from "./students.handlers";

const router: IRouter = Router();

router.get("/students", getStudents);
router.post("/students", postStudent);
router.get("/students/:id", getStudent);
router.patch("/students/:id", patchStudent);
router.post("/students/:id/withdraw", postWithdrawStudent);
router.post("/students/:id/billing-plan", postStudentBillingPlan);

export default router;
