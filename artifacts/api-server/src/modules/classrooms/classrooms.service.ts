import { db, classroomsTable } from "@workspace/db";
import { sql } from "drizzle-orm";

export interface ClassroomDTO {
  id: number;
  name: string;
  minAgeMonths: number;
  maxAgeMonths: number;
  capacity: number;
  checkedInCount: number;
  isInfantRoom: boolean;
}

async function countCheckedIn(classroomId: number, date: string): Promise<number> {
  const countResult = await db.execute(
    sql`SELECT COUNT(*) as cnt FROM attendance a
        JOIN students s ON s.id = a.student_id
        WHERE s.classroom_id = ${classroomId}
        AND a.date = ${date}
        AND a.check_in_time IS NOT NULL
        AND a.check_out_time IS NULL`
  );
  return Number((countResult.rows[0] as any)?.cnt ?? 0);
}

export async function listClassrooms(): Promise<ClassroomDTO[]> {
  const classrooms = await db.select().from(classroomsTable);
  const today = new Date().toISOString().slice(0, 10);

  return Promise.all(
    classrooms.map(async (classroom) => ({
      id: classroom.id,
      name: classroom.name,
      minAgeMonths: classroom.minAgeMonths,
      maxAgeMonths: classroom.maxAgeMonths,
      capacity: classroom.capacity,
      checkedInCount: await countCheckedIn(classroom.id, today),
      isInfantRoom: classroom.maxAgeMonths <= 18,
    }))
  );
}
