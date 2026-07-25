import { db, studentsTable, parentsTable, studentParentsTable, classroomsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { calcAgeMonths } from "../students/students.service";

export interface StudentWithParentsDTO {
  id: number;
  firstName: string;
  lastName: string;
  classroomName: string | null;
  parents: { id: number; firstName: string; lastName: string }[];
}

export interface FamilyDTO {
  id: number;
  firstName: string;
  lastName: string;
  phone: string | null;
  email: string | null;
  students: { id: number; firstName: string; lastName: string; classroomName: string | null }[];
}

export interface FamilyStudentDTO {
  id: number;
  firstName: string;
  lastName: string;
  classroomId: number;
  classroomName: string;
  dateOfBirth: string;
  enrollmentDate: string;
  ageMonths: number;
}

// Admin: all students with their parents (family-centric)
export async function listStudentsWithParents(): Promise<StudentWithParentsDTO[]> {
  const students = await db
    .select({ student: studentsTable, classroom: classroomsTable })
    .from(studentsTable)
    .leftJoin(classroomsTable, eq(studentsTable.classroomId, classroomsTable.id))
    .orderBy(studentsTable.firstName);

  return Promise.all(
    students.map(async ({ student, classroom }) => {
      const parentLinks = await db
        .select({ parent: parentsTable })
        .from(studentParentsTable)
        .innerJoin(parentsTable, eq(studentParentsTable.parentId, parentsTable.id))
        .where(eq(studentParentsTable.studentId, student.id));

      return {
        id: student.id,
        firstName: student.firstName,
        lastName: student.lastName,
        classroomName: classroom?.name ?? null,
        parents: parentLinks.map(({ parent }) => ({
          id: parent.id,
          firstName: parent.firstName,
          lastName: parent.lastName,
        })),
      };
    }),
  );
}

// Admin: all families with linked students
export async function listFamilies(): Promise<FamilyDTO[]> {
  const parents = await db.select().from(parentsTable);

  return Promise.all(
    parents.map(async (parent) => {
      const studentLinks = await db
        .select({ student: studentsTable, classroom: classroomsTable })
        .from(studentParentsTable)
        .innerJoin(studentsTable, eq(studentParentsTable.studentId, studentsTable.id))
        .leftJoin(classroomsTable, eq(studentsTable.classroomId, classroomsTable.id))
        .where(eq(studentParentsTable.parentId, parent.id));

      return {
        id: parent.id,
        firstName: parent.firstName,
        lastName: parent.lastName,
        phone: parent.phone ?? null,
        email: parent.email ?? null,
        students: studentLinks.map(({ student, classroom }) => ({
          id: student.id,
          firstName: student.firstName,
          lastName: student.lastName,
          classroomName: classroom?.name ?? null,
        })),
      };
    }),
  );
}

// Parent: list their own students
export async function listStudentsForParent(parentId: number): Promise<FamilyStudentDTO[]> {
  const links = await db
    .select({ student: studentsTable, classroom: classroomsTable })
    .from(studentParentsTable)
    .innerJoin(studentsTable, eq(studentParentsTable.studentId, studentsTable.id))
    .leftJoin(classroomsTable, eq(studentsTable.classroomId, classroomsTable.id))
    .where(eq(studentParentsTable.parentId, parentId));

  return links.map(({ student, classroom }) => ({
    id: student.id,
    firstName: student.firstName,
    lastName: student.lastName,
    classroomId: student.classroomId,
    classroomName: classroom?.name ?? "",
    dateOfBirth: student.dateOfBirth,
    enrollmentDate: student.enrollmentDate,
    ageMonths: calcAgeMonths(student.dateOfBirth),
  }));
}
