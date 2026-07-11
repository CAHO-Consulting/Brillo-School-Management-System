export const ROLE_VALUES = ["teacher", "elevated_teacher", "administrator", "super_admin"] as const;

export const ROLE_TO_STAFF_ID: Record<string, number> = { admin: 5, super_admin: 6 };

export function roleLabelKey(role: string): string {
  return `staff.role.${role}`;
}
