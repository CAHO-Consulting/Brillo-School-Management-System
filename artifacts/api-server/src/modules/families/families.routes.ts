import { Router, type IRouter } from "express";
import { getAdminStudents, getAdminFamilies, getParentStudents } from "./families.handlers";

const router: IRouter = Router();

router.get("/admin/students", getAdminStudents);
router.get("/admin/families", getAdminFamilies);
router.get("/parents/:id/students", getParentStudents);

export default router;
