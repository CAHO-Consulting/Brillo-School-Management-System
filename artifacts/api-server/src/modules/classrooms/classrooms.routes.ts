import { Router, type IRouter } from "express";
import { getClassrooms } from "./classrooms.handlers";

const router: IRouter = Router();

router.get("/classrooms", getClassrooms);

export default router;
