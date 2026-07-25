import { Router, type IRouter } from "express";
import { getStaff, postStaff, getStaffMember, patchStaffRole } from "./staff.handlers";

const router: IRouter = Router();

router.get("/staff", getStaff);
router.post("/staff", postStaff);
router.get("/staff/:id", getStaffMember);
router.patch("/staff/:id/role", patchStaffRole);

export default router;
