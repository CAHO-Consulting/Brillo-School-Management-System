import { Router, type IRouter } from "express";
import { getAuditLog } from "./audit-log.handlers";

const router: IRouter = Router();

router.get("/audit-log", getAuditLog);

export default router;
