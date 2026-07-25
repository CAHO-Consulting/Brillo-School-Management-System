import { db, schoolsTable } from "@workspace/db";

export interface SchoolSettingsDTO {
  id: number;
  name: string;
  address: string;
  timezone: string;
  photoRetentionHours: number;
  latePickupGraceMinutes: number;
  closingHour: number;
  paymentReference: string | null;
}

function toDTO(school: typeof schoolsTable.$inferSelect): SchoolSettingsDTO {
  return {
    id: school.id,
    name: school.name,
    address: school.address,
    timezone: school.timezone,
    photoRetentionHours: school.photoRetentionHours,
    latePickupGraceMinutes: school.latePickupGraceMinutes,
    closingHour: school.closingHour,
    paymentReference: school.paymentReference ?? null,
  };
}

export async function getSchoolSettings(): Promise<SchoolSettingsDTO | null> {
  const [school] = await db.select().from(schoolsTable).limit(1 as any);
  return school ? toDTO(school) : null;
}

export async function updateSchoolSettings(input: {
  name?: string;
  address?: string;
  timezone?: string;
  photoRetentionHours?: number;
  latePickupGraceMinutes?: number;
  closingHour?: number;
  paymentReference?: string | null;
}): Promise<SchoolSettingsDTO> {
  const updateData = Object.fromEntries(
    Object.entries(input).filter(([, value]) => value !== undefined),
  );

  const [school] = await db.update(schoolsTable)
    .set(updateData)
    .returning();

  return toDTO(school);
}
