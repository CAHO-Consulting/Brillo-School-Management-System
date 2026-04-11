import { Router, type IRouter } from "express";
import { seedDatabase } from "../lib/seed";

const router: IRouter = Router();

router.get("/seed", async (req, res): Promise<void> => {
  req.log.info("Seeding database...");
  await seedDatabase();
  req.log.info("Database seeded successfully");
  res.json({ message: "Database seeded successfully" });
});

export default router;
