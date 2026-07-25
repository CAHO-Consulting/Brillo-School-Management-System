import { db, classroomsTable } from "@workspace/db";
import { sql } from "drizzle-orm";

export interface ClassroomOccupancyDTO {
  classroomId: number;
  classroomName: string;
  checkedIn: number;
  capacity: number;
}

export interface RecentActivityDTO {
  id: number;
  staffId: number;
  staffName: string;
  content: string;
  photoUrl: string | null;
  createdAt: string;
  studentIds: number[];
}

export interface CheckinTrendPointDTO {
  day: string;
  count: number;
}

export interface UnpaidInvoicesSummaryDTO {
  count: number;
  totalCents: number;
}

export interface DashboardSummaryDTO {
  totalCheckedIn: number;
  staffClockedIn: number;
  pendingDocumentExpirations: number;
  unpaidInvoicesCount: number;
  unpaidInvoicesTotalCents: number;
  classroomOccupancy: ClassroomOccupancyDTO[];
  recentActivity: RecentActivityDTO[];
  checkinTrend: CheckinTrendPointDTO[];
}

function todayStr(): string {
  return new Date().toISOString().slice(0, 10);
}

async function getTotalCheckedInToday(date: string): Promise<number> {
  const result = await db.execute(
    sql`SELECT COUNT(*) as cnt FROM attendance WHERE date = ${date} AND check_in_time IS NOT NULL AND check_out_time IS NULL`
  );
  return Number((result.rows[0] as any)?.cnt ?? 0);
}

async function getStaffClockedInCount(): Promise<number> {
  const result = await db.execute(
    sql`SELECT COUNT(*) as cnt FROM clock_records WHERE clock_out IS NULL`
  );
  return Number((result.rows[0] as any)?.cnt ?? 0);
}

// Documents expiring within the next 60 days
async function getPendingDocumentExpirations(date: string): Promise<number> {
  const sixtyDaysFromNow = new Date();
  sixtyDaysFromNow.setDate(sixtyDaysFromNow.getDate() + 60);
  const result = await db.execute(
    sql`SELECT COUNT(*) as cnt FROM documents WHERE expiration_date IS NOT NULL AND expiration_date >= ${date} AND expiration_date <= ${sixtyDaysFromNow.toISOString().slice(0, 10)}`
  );
  return Number((result.rows[0] as any)?.cnt ?? 0);
}

async function getUnpaidInvoicesSummary(): Promise<UnpaidInvoicesSummaryDTO> {
  const result = await db.execute(
    sql`SELECT COUNT(*) as cnt, COALESCE(SUM(total_cents), 0) as total FROM invoices WHERE status IN ('due', 'overdue')`
  );
  return {
    count: Number((result.rows[0] as any)?.cnt ?? 0),
    totalCents: Number((result.rows[0] as any)?.total ?? 0),
  };
}

async function getClassroomOccupancy(date: string): Promise<ClassroomOccupancyDTO[]> {
  const classrooms = await db.select().from(classroomsTable);
  return Promise.all(classrooms.map(async (classroom) => {
    const result = await db.execute(
      sql`SELECT COUNT(*) as cnt FROM attendance a JOIN students s ON s.id = a.student_id WHERE s.classroom_id = ${classroom.id} AND a.date = ${date} AND a.check_in_time IS NOT NULL AND a.check_out_time IS NULL`
    );
    return {
      classroomId: classroom.id,
      classroomName: classroom.name,
      checkedIn: Number((result.rows[0] as any)?.cnt ?? 0),
      capacity: classroom.capacity,
    };
  }));
}

async function getRecentActivity(limit: number): Promise<RecentActivityDTO[]> {
  const recentPosts = await db.execute(
    sql`SELECT ap.id, ap.staff_id, ap.content, ap.photo_url, ap.created_at, s.first_name, s.last_name FROM activity_posts ap LEFT JOIN staff s ON s.id = ap.staff_id ORDER BY ap.created_at DESC LIMIT ${limit}`
  );

  return Promise.all((recentPosts.rows as any[]).map(async (post) => {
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
      studentIds: (studentLinks.rows as any[]).map((r) => r.student_id),
    };
  }));
}

// Students who checked in each day over the last `days`, regardless of check-out
async function getCheckinTrend(days: number): Promise<CheckinTrendPointDTO[]> {
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - (days - 1));
  const trendResult = await db.execute(
    sql`SELECT date::text AS day, COUNT(*) AS cnt
        FROM attendance
        WHERE date >= ${startDate.toISOString().slice(0, 10)}
          AND check_in_time IS NOT NULL
        GROUP BY date
        ORDER BY date ASC`
  );

  // Fill in any missing days with 0 so the sparkline has `days` points
  const trendMap = new Map(
    (trendResult.rows as any[]).map((r) => [r.day, Number(r.cnt)])
  );
  const trend: CheckinTrendPointDTO[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    trend.push({ day: key, count: trendMap.get(key) ?? 0 });
  }
  return trend;
}

export async function getDashboardSummary(): Promise<DashboardSummaryDTO> {
  const today = todayStr();

  const [
    totalCheckedIn,
    staffClockedIn,
    pendingDocumentExpirations,
    unpaidInvoices,
    classroomOccupancy,
    recentActivity,
    checkinTrend,
  ] = await Promise.all([
    getTotalCheckedInToday(today),
    getStaffClockedInCount(),
    getPendingDocumentExpirations(today),
    getUnpaidInvoicesSummary(),
    getClassroomOccupancy(today),
    getRecentActivity(10),
    getCheckinTrend(7),
  ]);

  return {
    totalCheckedIn,
    staffClockedIn,
    pendingDocumentExpirations,
    unpaidInvoicesCount: unpaidInvoices.count,
    unpaidInvoicesTotalCents: unpaidInvoices.totalCents,
    classroomOccupancy,
    recentActivity,
    checkinTrend,
  };
}
