import type { Conversation } from "@workspace/api-client-react";

export function buildConvMap(conversations: Conversation[]): Map<number, { teacher?: Conversation; admin?: Conversation }> {
  const m = new Map<number, { teacher?: Conversation; admin?: Conversation }>();
  for (const conv of conversations) {
    const entry = m.get(conv.studentId!) ?? {};
    if (conv.staffGroup === "teacher") entry.teacher = conv;
    else if (conv.staffGroup === "admin") entry.admin = conv;
    m.set(conv.studentId!, entry);
  }
  return m;
}

export const STAFF_GROUP_BADGE: Record<"teacher" | "admin", { badgeClass: string; labelKey: string }> = {
  teacher: { badgeClass: "bg-secondary/15 text-secondary", labelKey: "messages.role_lead_teacher" },
  admin:   { badgeClass: "bg-amber-100 text-amber-700",    labelKey: "messages.role_admin" },
};
