import type { Classroom } from "@workspace/api-client-react";

export function roleLabel(role: string, t: (k: string) => string): string {
  const map: Record<string, string> = {
    teacher:          t("messages.role_teacher"),
    elevated_teacher: t("messages.role_lead_teacher"),
    administrator:    t("messages.role_admin"),
    super_admin:      t("role.super_admin"),
  };
  return map[role] ?? role;
}

export function roleColor(role: string): string {
  if (role === "administrator" || role === "super_admin") return "bg-amber-100 text-amber-700";
  if (role === "elevated_teacher") return "bg-secondary/15 text-secondary";
  return "bg-muted text-muted-foreground";
}

export function targetLabel(target: string, classroomId: number | null, classrooms: Classroom[], t: (k: string) => string): string {
  if (target === "all_families") return t("messages.announce_all_families");
  if (target === "all_staff")    return t("messages.announce_all_staff");
  if (target === "classroom" && classroomId) {
    const room = classrooms.find((c) => c.id === classroomId);
    return room?.name ?? t("messages.announce_classroom");
  }
  return target;
}

export function targetColor(target: string): string {
  if (target === "all_families") return "bg-primary/10 text-primary";
  if (target === "all_staff")    return "bg-secondary/15 text-secondary";
  return "bg-amber-100 text-amber-700";
}
