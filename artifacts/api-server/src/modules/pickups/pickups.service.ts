import { db, authorizedPickupsTable } from "@workspace/db";
import { eq } from "drizzle-orm";

export interface AuthorizedPickupDTO {
  id: number;
  name: string;
  relationship: string;
  idFileName: string;
}

export async function addAuthorizedPickup(studentId: number, input: {
  name: string;
  relationship: string;
  idFileName: string;
}): Promise<AuthorizedPickupDTO> {
  const [pickup] = await db.insert(authorizedPickupsTable).values({
    studentId,
    name: input.name,
    relationship: input.relationship,
    idFileName: input.idFileName,
  }).returning();

  return { id: pickup.id, name: pickup.name, relationship: pickup.relationship, idFileName: pickup.idFileName! };
}

export async function removeAuthorizedPickup(id: number): Promise<boolean> {
  const [deleted] = await db.delete(authorizedPickupsTable).where(eq(authorizedPickupsTable.id, id)).returning();
  return !!deleted;
}
