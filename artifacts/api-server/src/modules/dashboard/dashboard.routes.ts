import { Router, type IRouter } from "express";
import { getDashboard } from "./dashboard.handlers";

const router: IRouter = Router();

router.get("/dashboard", getDashboard);

export default router;
