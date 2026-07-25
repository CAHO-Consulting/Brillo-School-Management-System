import { Router, type IRouter } from "express";
import { getParents, postStudentParent, deleteStudentParent, patchParentNotifications } from "./parents.handlers";

const router: IRouter = Router();

router.get("/parents", getParents);
router.post("/students/:id/parents", postStudentParent);
router.delete("/students/:id/parents/:parentId", deleteStudentParent);
router.patch("/parents/:parentId/notifications", patchParentNotifications);

export default router;
