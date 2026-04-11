import { Router, type IRouter } from "express";
import { db, classroomsTable } from "@workspace/db";
import { sql } from "drizzle-orm";

const router: IRouter = Router();

router.get("/classrooms", async (req, res): Promise<void> => {
  const classrooms = await db.select().from(classroomsTable);
  const today = new Date().toISOString().slice(0, 10);

  const result = await Promise.all(
    classrooms.map(async (classroom) => {
      const countResult = await db.execute(
        sql`SELECT COUNT(*) as cnt FROM attendance a 
            JOIN students s ON s.id = a.student_id 
            WHERE s.classroom_id = ${classroom.id} 
            AND a.date = ${today} 
            AND a.check_in_time IS NOT NULL 
            AND a.check_out_time IS NULL`
      );
      const cnt = Number((countResult.rows[0] as any)?.cnt ?? 0);

      return {
        id: classroom.id,
        name: classroom.name,
        minAgeMonths: classroom.minAgeMonths,
        maxAgeMonths: classroom.maxAgeMonths,
        capacity: classroom.capacity,
        checkedInCount: cnt,
        isInfantRoom: classroom.maxAgeMonths <= 18,
      };
    })
  );

  res.json(result);
});

export default router;
