export const CLASSROOM_IDS: Record<string, number> = { teacher: 1, elevated_teacher: 3 };
export const STAFF_IDS: Record<string, number>     = { teacher: 1, elevated_teacher: 3 };

export const ROLE_LABEL_KEYS: Record<string, string> = {
  teacher:          "staff.role.teacher",
  elevated_teacher: "staff.role.elevated_teacher",
  administrator:    "staff.role.admin",
  super_admin:      "staff.role.super_admin",
};

export const DAY_LABELS    = ["M", "T", "W", "T", "F", "S", "S"] as const;
export const STANDARD_HOURS = 8;
