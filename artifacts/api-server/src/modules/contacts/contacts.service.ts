import { db, studentsTable, parentsTable, studentParentsTable, staffTable, classroomsTable } from "@workspace/db";
import { eq, and, inArray, or } from "drizzle-orm";

export interface StaffContactDTO {
  id: number;
  firstName: string;
  lastName: string;
  role: string;
  classroomName: string | null;
}

export interface ClassroomContactDTO {
  studentId: number;
  studentFirstName: string;
  studentLastName: string;
  parents: {
    id: number;
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    relationship: string;
  }[];
}

// Staff a parent can message: lead teachers of their children's classrooms, plus all admins
export async function getStaffContactsForParent(parentId: number): Promise<StaffContactDTO[]> {
  const studentLinks = await db.select({ studentId: studentParentsTable.studentId })
    .from(studentParentsTable)
    .where(eq(studentParentsTable.parentId, parentId));
  const studentIds = studentLinks.map((l) => l.studentId);

  let classroomIds: number[] = [];
  if (studentIds.length > 0) {
    const students = await db.select({ classroomId: studentsTable.classroomId, firstName: studentsTable.firstName, lastName: studentsTable.lastName, id: studentsTable.id })
      .from(studentsTable)
      .where(inArray(studentsTable.id, studentIds));
    classroomIds = students.filter((s) => s.classroomId !== null).map((s) => s.classroomId as number);
  }

  const teacherResults: { id: number; firstName: string; lastName: string; role: string; classroomId: number | null }[] = [];
  if (classroomIds.length > 0) {
    const teachers = await db.select({
      id: staffTable.id,
      firstName: staffTable.firstName,
      lastName: staffTable.lastName,
      role: staffTable.role,
      classroomId: staffTable.classroomId,
    }).from(staffTable)
      .where(and(
        inArray(staffTable.classroomId, classroomIds),
        or(eq(staffTable.role, "teacher"), eq(staffTable.role, "elevated_teacher"))
      ));
    teacherResults.push(...teachers);
  }

  const admins = await db.select({
    id: staffTable.id,
    firstName: staffTable.firstName,
    lastName: staffTable.lastName,
    role: staffTable.role,
    classroomId: staffTable.classroomId,
  }).from(staffTable)
    .where(or(eq(staffTable.role, "administrator"), eq(staffTable.role, "super_admin")));

  const seen = new Set<number>();
  const contacts: { id: number; firstName: string; lastName: string; role: string; classroomId: number | null }[] = [];
  for (const s of [...teacherResults, ...admins]) {
    if (!seen.has(s.id)) { seen.add(s.id); contacts.push(s); }
  }

  const allClassroomIds = [...new Set(contacts.map((c) => c.classroomId).filter(Boolean) as number[])];
  const classrooms = allClassroomIds.length > 0
    ? await db.select().from(classroomsTable).where(inArray(classroomsTable.id, allClassroomIds))
    : [];
  const classroomMap = new Map(classrooms.map((c) => [c.id, c.name]));

  return contacts.map((c) => ({
    id: c.id,
    firstName: c.firstName,
    lastName: c.lastName,
    role: c.role,
    classroomName: c.classroomId ? (classroomMap.get(c.classroomId) ?? null) : null,
  }));
}

export async function getClassroomContacts(classroomId: number): Promise<ClassroomContactDTO[]> {
  const students = await db.select().from(studentsTable).where(eq(studentsTable.classroomId, classroomId));

  return Promise.all(students.map(async (student) => {
    const parentLinks = await db.select({ parent: parentsTable, relationship: studentParentsTable.relationship })
      .from(studentParentsTable)
      .innerJoin(parentsTable, eq(studentParentsTable.parentId, parentsTable.id))
      .where(eq(studentParentsTable.studentId, student.id));

    return {
      studentId: student.id,
      studentFirstName: student.firstName,
      studentLastName: student.lastName,
      parents: parentLinks.map(({ parent, relationship }) => ({
        id: parent.id,
        firstName: parent.firstName,
        lastName: parent.lastName,
        email: parent.email,
        phone: parent.phone,
        relationship,
      })),
    };
  }));
}
