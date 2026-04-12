import { Router, type IRouter } from "express";
import { db, studentsTable, classroomsTable, staffTable, clockRecordsTable, attendanceTable, invoicesTable, documentsTable, activityPostsTable, activityPostStudentsTable } from "@workspace/db";
import { eq, sql, and } from "drizzle-orm";

const router: IRouter = Router();

router.get("/dashboard", async (_req, res): Promise<void> => {
  const today = new Date().toISOString().slice(0, 10);

  // Total checked in today
  const checkedInResult = await db.execute(
    sql`SELECT COUNT(*) as cnt FROM attendance WHERE date = ${today} AND check_in_time IS NOT NULL AND check_out_time IS NULL`
  );
  const totalCheckedIn = Number((checkedInResult.rows[0] as any)?.cnt ?? 0);

  // Staff clocked in
  const clockedInResult = await db.execute(
    sql`SELECT COUNT(*) as cnt FROM clock_records WHERE clock_out IS NULL`
  );
  const staffClockedIn = Number((clockedInResult.rows[0] as any)?.cnt ?? 0);

  // Pending document expirations (within 60 days)
  const sixtyDaysFromNow = new Date();
  sixtyDaysFromNow.setDate(sixtyDaysFromNow.getDate() + 60);
  const docExpResult = await db.execute(
    sql`SELECT COUNT(*) as cnt FROM documents WHERE expiration_date IS NOT NULL AND expiration_date >= ${today} AND expiration_date <= ${sixtyDaysFromNow.toISOString().slice(0, 10)}`
  );
  const pendingDocumentExpirations = Number((docExpResult.rows[0] as any)?.cnt ?? 0);

  // Unpaid invoices
  const unpaidResult = await db.execute(
    sql`SELECT COUNT(*) as cnt, COALESCE(SUM(total_cents), 0) as total FROM invoices WHERE status IN ('due', 'overdue')`
  );
  const unpaidInvoicesCount = Number((unpaidResult.rows[0] as any)?.cnt ?? 0);
  const unpaidInvoicesTotalCents = Number((unpaidResult.rows[0] as any)?.total ?? 0);

  // Classroom occupancy
  const classrooms = await db.select().from(classroomsTable);
  const classroomOccupancy = await Promise.all(classrooms.map(async classroom => {
    const result = await db.execute(
      sql`SELECT COUNT(*) as cnt FROM attendance a JOIN students s ON s.id = a.student_id WHERE s.classroom_id = ${classroom.id} AND a.date = ${today} AND a.check_in_time IS NOT NULL AND a.check_out_time IS NULL`
    );
    const cnt = Number((result.rows[0] as any)?.cnt ?? 0);
    return {
      classroomId: classroom.id,
      classroomName: classroom.name,
      checkedIn: cnt,
      capacity: classroom.capacity,
    };
  }));

  // Recent activity posts (last 10)
  const recentPosts = await db.execute(
    sql`SELECT ap.id, ap.staff_id, ap.content, ap.photo_url, ap.created_at, s.first_name, s.last_name FROM activity_posts ap LEFT JOIN staff s ON s.id = ap.staff_id ORDER BY ap.created_at DESC LIMIT 10`
  );

  const recentActivity = await Promise.all((recentPosts.rows as any[]).map(async (post) => {
    const studentLinks = await db.execute(
      sql`SELECT student_id FROM activity_post_students WHERE activity_post_id = ${post.id}`
    );
    return {
      id: post.id,
      staffId: post.staff_id,
      staffName: post.first_name ? `${post.first_name} ${post.last_name}` : "Unknown",
      content: post.content,
      photoUrl: post.photo_url ?? null,
      createdAt: post.created_at instanceof Date ? post.created_at.toISOString() : String(post.created_at),
      studentIds: (studentLinks.rows as any[]).map(r => r.student_id),
    };
  }));

  // 7-day check-in trend (students who checked in each day, regardless of check-out)
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
  const trendResult = await db.execute(
    sql`SELECT date::text AS day, COUNT(*) AS cnt
        FROM attendance
        WHERE date >= ${sevenDaysAgo.toISOString().slice(0, 10)}
          AND check_in_time IS NOT NULL
        GROUP BY date
        ORDER BY date ASC`
  );
  // Fill in any missing days with 0 so the sparkline has 7 points
  const trendMap = new Map(
    (trendResult.rows as any[]).map((r) => [r.day, Number(r.cnt)])
  );
  const checkinTrend: { day: string; count: number }[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    checkinTrend.push({ day: key, count: trendMap.get(key) ?? 0 });
  }

  res.json({
    totalCheckedIn,
    staffClockedIn,
    pendingDocumentExpirations,
    unpaidInvoicesCount,
    unpaidInvoicesTotalCents,
    classroomOccupancy,
    recentActivity,
    checkinTrend,
  });
});

export default router;
