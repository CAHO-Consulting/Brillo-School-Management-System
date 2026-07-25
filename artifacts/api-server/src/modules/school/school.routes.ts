import { Router, type IRouter } from "express";
import { getSchoolSettingsHandler, patchSchoolSettings } from "./school.handlers";

const router: IRouter = Router();

router.get("/school/settings", getSchoolSettingsHandler);
router.patch("/school/settings", patchSchoolSettings);

export default router;
