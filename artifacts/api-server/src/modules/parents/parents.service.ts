import { db, parentsTable, studentParentsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";

export interface ParentDTO {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  notificationPush: boolean;
  notificationSms: boolean;
  notificationEmail: boolean;
}

export interface NotificationPrefsDTO {
  notificationPush: boolean;
  notificationSms: boolean;
  notificationEmail: boolean;
}

export async function listParents(): Promise<ParentDTO[]> {
  const parents = await db.select().from(parentsTable);
  return parents.map((p) => ({
    id: p.id,
    firstName: p.firstName,
    lastName: p.lastName,
    email: p.email,
    phone: p.phone,
    notificationPush: p.notificationPush,
    notificationSms: p.notificationSms,
    notificationEmail: p.notificationEmail,
  }));
}

export async function addStudentParent(studentId: number, input: {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  relationship: string;
}): Promise<void> {
  const [parent] = await db.insert(parentsTable).values({
    firstName: input.firstName,
    lastName: input.lastName,
    email: input.email,
    phone: input.phone,
  }).returning();

  await db.insert(studentParentsTable).values({
    studentId,
    parentId: parent.id,
    relationship: input.relationship,
  });
}

export async function removeStudentParent(studentId: number, parentId: number): Promise<void> {
  await db.delete(studentParentsTable).where(
    and(eq(studentParentsTable.studentId, studentId), eq(studentParentsTable.parentId, parentId))
  );
}

export async function updateParentNotifications(
  parentId: number,
  updates: Partial<NotificationPrefsDTO>,
): Promise<NotificationPrefsDTO | null> {
  const [updated] = await db.update(parentsTable).set(updates).where(eq(parentsTable.id, parentId)).returning();
  if (!updated) return null;

  return {
    notificationPush: updated.notificationPush,
    notificationSms: updated.notificationSms,
    notificationEmail: updated.notificationEmail,
  };
}
