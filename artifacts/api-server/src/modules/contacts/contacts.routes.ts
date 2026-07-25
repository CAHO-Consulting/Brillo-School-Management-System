import { Router, type IRouter } from "express";
import { getParentStaffContacts, getClassroomContactsHandler } from "./contacts.handlers";

const router: IRouter = Router();

router.get("/parents/:parentId/staff-contacts", getParentStaffContacts);
router.get("/classroom/:classroomId/contacts", getClassroomContactsHandler);

export default router;
