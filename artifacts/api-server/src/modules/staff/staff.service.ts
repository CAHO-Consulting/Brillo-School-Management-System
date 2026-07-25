import { db, staffTable, classroomsTable } from "@workspace/db";
import { eq, sql } from "drizzle-orm";
import { getClockStatus } from "../clock-records/clock-records.service";

export interface StaffMemberDTO {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  role: string;
  classroomId: number | null;
  classroomName: string | null;
  startDate: string;
  isClockedIn: boolean;
  clockInTime: string | null;
}

export const VALID_STAFF_ROLES = ["teacher", "elevated_teacher", "administrator", "super_admin"];

async function getDefaultSchoolId(): Promise<number> {
  const result = await db.execute(sql`SELECT id FROM schools LIMIT 1`);
  return Number((result.rows[0] as any)?.id ?? 1);
}

export async function listStaff(): Promise<StaffMemberDTO[]> {
  const members = await db.select({ staff: staffTable, classroom: classroomsTable })
    .from(staffTable)
    .leftJoin(classroomsTable, eq(staffTable.classroomId, classroomsTable.id));

  return Promise.all(members.map(async ({ staff, classroom }) => {
    const { isClockedIn, clockInTime } = await getClockStatus(staff.id);
    return {
      id: staff.id,
      firstName: staff.firstName,
      lastName: staff.lastName,
      email: staff.email,
      phone: staff.phone,
      role: staff.role,
      classroomId: staff.classroomId ?? null,
      classroomName: classroom?.name ?? null,
      startDate: staff.startDate,
      isClockedIn,
      clockInTime,
    };
  }));
}

export async function createStaff(input: {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  role: string;
  classroomId?: number | null;
  startDate: string;
}): Promise<StaffMemberDTO> {
  const schoolId = await getDefaultSchoolId();

  const [staff] = await db.insert(staffTable).values({
    schoolId,
    classroomId: input.classroomId ?? null,
    firstName: input.firstName,
    lastName: input.lastName,
    email: input.email,
    phone: input.phone,
    role: input.role,
    startDate: input.startDate,
  }).returning();

  const [classroom] = staff.classroomId
    ? await db.select().from(classroomsTable).where(eq(classroomsTable.id, staff.classroomId))
    : [null];

  return {
    id: staff.id,
    firstName: staff.firstName,
    lastName: staff.lastName,
    email: staff.email,
    phone: staff.phone,
    role: staff.role,
    classroomId: staff.classroomId ?? null,
    classroomName: classroom?.name ?? null,
    startDate: staff.startDate,
    isClockedIn: false,
    clockInTime: null,
  };
}

export async function getStaffById(id: number): Promise<StaffMemberDTO | null> {
  const [result] = await db.select({ staff: staffTable, classroom: classroomsTable })
    .from(staffTable)
    .leftJoin(classroomsTable, eq(staffTable.classroomId, classroomsTable.id))
    .where(eq(staffTable.id, id));

  if (!result) return null;

  const { isClockedIn, clockInTime } = await getClockStatus(id);

  return {
    id: result.staff.id,
    firstName: result.staff.firstName,
    lastName: result.staff.lastName,
    email: result.staff.email,
    phone: result.staff.phone,
    role: result.staff.role,
    classroomId: result.staff.classroomId ?? null,
    classroomName: result.classroom?.name ?? null,
    startDate: result.staff.startDate,
    isClockedIn,
    clockInTime,
  };
}

export async function updateStaffRole(id: number, role: string): Promise<{ id: number; role: string } | null> {
  const [updated] = await db.update(staffTable)
    .set({ role })
    .where(eq(staffTable.id, id))
    .returning();

  return updated ? { id: updated.id, role: updated.role } : null;
}
