import { useI18n } from "@/lib/i18n";
import { Avatar } from "@/components/Avatar";
import { Mail, Phone, Calendar } from "lucide-react";
import type { StaffMember } from "@workspace/api-client-react";
import { ROLE_LABEL_KEYS } from "../constants";
import { fmtStartDate } from "../helpers";

export function TeacherProfileCard({ staff }: { staff: StaffMember }) {
  const { t } = useI18n();
  const roleKey = ROLE_LABEL_KEYS[staff.role] ?? "staff.role.teacher";

  return (
    <div className="bg-card border border-card-border rounded-2xl p-5 shadow-xs">
      <div className="flex items-center gap-4 mb-4">
        <div className="shrink-0">
          <Avatar firstName={staff.firstName} lastName={staff.lastName} size="lg" colorIndex={staff.id} />
        </div>
        <div className="min-w-0">
          <div className="text-xl font-bold text-foreground leading-tight truncate" style={{ fontFamily: "Fraunces, serif" }}>
            {staff.firstName} {staff.lastName}
          </div>
          <div className="flex items-center gap-2 mt-1 flex-wrap">
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-primary/10 text-primary">
              {t(roleKey)}
            </span>
            {staff.classroomName && (
              <span className="text-xs text-muted-foreground font-medium">· {staff.classroomName}</span>
            )}
          </div>
        </div>
      </div>

      <div className="border-t border-border mb-4" />

      <div className="space-y-2.5">
        {staff.email && (
          <a href={`mailto:${staff.email}`} className="flex items-center gap-3 group">
            <div className="w-8 h-8 rounded-xl bg-muted flex items-center justify-center shrink-0">
              <Mail className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-colors" />
            </div>
            <span className="text-sm text-foreground group-hover:text-primary transition-colors truncate">{staff.email}</span>
          </a>
        )}
        {staff.phone && (
          <a href={`tel:${staff.phone}`} className="flex items-center gap-3 group">
            <div className="w-8 h-8 rounded-xl bg-muted flex items-center justify-center shrink-0">
              <Phone className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-colors" />
            </div>
            <span className="text-sm text-foreground group-hover:text-primary transition-colors">{staff.phone}</span>
          </a>
        )}
        {staff.startDate && (
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-muted flex items-center justify-center shrink-0">
              <Calendar className="w-4 h-4 text-muted-foreground" />
            </div>
            <span className="text-sm text-muted-foreground">{t("profile.since", { date: fmtStartDate(staff.startDate) })}</span>
          </div>
        )}
      </div>
    </div>
  );
}
