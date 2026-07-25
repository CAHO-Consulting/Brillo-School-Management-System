import { Router, type IRouter } from "express";
import { postAuthorizedPickup, deleteAuthorizedPickup } from "./pickups.handlers";

const router: IRouter = Router();

router.post("/students/:id/authorized-pickups", postAuthorizedPickup);
router.delete("/authorized-pickups/:id", deleteAuthorizedPickup);

export default router;
