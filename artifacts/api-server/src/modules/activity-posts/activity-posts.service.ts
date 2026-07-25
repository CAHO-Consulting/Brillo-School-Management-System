import { db, activityPostsTable, activityPostStudentsTable, staffTable, studentsTable } from "@workspace/db";
import { eq, inArray, desc } from "drizzle-orm";

export interface ActivityPostDTO {
  id: number;
  staffId: number;
  staffName: string;
  content: string;
  photoUrl: string | null;
  createdAt: string;
  studentIds: number[];
}

export interface CreateActivityPostInput {
  staffId: number;
  content: string;
  photoUrl?: string | null;
  studentIds?: number[];
}

async function toDTO(
  post: typeof activityPostsTable.$inferSelect,
  staff: typeof staffTable.$inferSelect | null,
): Promise<ActivityPostDTO> {
  const links = await db.select({ studentId: activityPostStudentsTable.studentId })
    .from(activityPostStudentsTable)
    .where(eq(activityPostStudentsTable.activityPostId, post.id));

  return {
    id: post.id,
    staffId: post.staffId,
    staffName: staff ? `${staff.firstName} ${staff.lastName}` : "Unknown",
    content: post.content,
    photoUrl: post.photoUrl ?? null,
    createdAt: post.createdAt.toISOString(),
    studentIds: links.map((l) => l.studentId),
  };
}

async function postsToDTOs(rows: { post: typeof activityPostsTable.$inferSelect; staff: typeof staffTable.$inferSelect | null }[]): Promise<ActivityPostDTO[]> {
  return Promise.all(rows.map(({ post, staff }) => toDTO(post, staff)));
}

export async function listActivityForStudent(studentId: number): Promise<ActivityPostDTO[]> {
  const postLinks = await db.select({ activityPostId: activityPostStudentsTable.activityPostId })
    .from(activityPostStudentsTable)
    .where(eq(activityPostStudentsTable.studentId, studentId));

  const postIds = postLinks.map((l) => l.activityPostId);
  if (postIds.length === 0) return [];

  const rows = await db.select({ post: activityPostsTable, staff: staffTable })
    .from(activityPostsTable)
    .leftJoin(staffTable, eq(activityPostsTable.staffId, staffTable.id))
    .where(inArray(activityPostsTable.id, postIds))
    .orderBy(desc(activityPostsTable.createdAt));

  return postsToDTOs(rows);
}

export async function listActivityFeed(studentId: number | null): Promise<ActivityPostDTO[]> {
  if (studentId !== null) return listActivityForStudent(studentId);

  const rows = await db.select({ post: activityPostsTable, staff: staffTable })
    .from(activityPostsTable)
    .leftJoin(staffTable, eq(activityPostsTable.staffId, staffTable.id))
    .orderBy(desc(activityPostsTable.createdAt))
    .limit(50);

  return postsToDTOs(rows);
}

export async function listActivityForClassroom(classroomId: number): Promise<ActivityPostDTO[]> {
  const students = await db.select().from(studentsTable)
    .where(eq(studentsTable.classroomId, classroomId));
  const studentIds = students.map((s) => s.id);
  if (studentIds.length === 0) return [];

  const postLinks = await db.select({ activityPostId: activityPostStudentsTable.activityPostId })
    .from(activityPostStudentsTable)
    .where(inArray(activityPostStudentsTable.studentId, studentIds));

  const postIds = [...new Set(postLinks.map((l) => l.activityPostId))];
  if (postIds.length === 0) return [];

  const rows = await db.select({ post: activityPostsTable, staff: staffTable })
    .from(activityPostsTable)
    .leftJoin(staffTable, eq(activityPostsTable.staffId, staffTable.id))
    .where(inArray(activityPostsTable.id, postIds))
    .orderBy(desc(activityPostsTable.createdAt));

  return postsToDTOs(rows);
}

export async function createActivityPost(input: CreateActivityPostInput): Promise<ActivityPostDTO> {
  const [post] = await db.insert(activityPostsTable).values({
    staffId: input.staffId,
    content: input.content,
    photoUrl: input.photoUrl ?? null,
  }).returning();

  const studentIds = input.studentIds ?? [];
  if (studentIds.length > 0) {
    await db.insert(activityPostStudentsTable).values(
      studentIds.map((sid) => ({ activityPostId: post.id, studentId: sid }))
    );
  }

  const [staff] = await db.select().from(staffTable).where(eq(staffTable.id, input.staffId));
  return toDTO(post, staff ?? null);
}
