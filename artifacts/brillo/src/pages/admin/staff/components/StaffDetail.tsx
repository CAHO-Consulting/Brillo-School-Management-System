import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { fmtDate } from "@/lib/fmt";
import { StatusBadge } from "@/components/StatusBadge";
import { Avatar } from "@/components/Avatar";
import { ArrowLeft } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { useI18n } from "@/lib/i18n";
import { useRole } from "@/lib/role";
import type { StaffMember } from "@workspace/api-client-react";
import { ROLE_VALUES, ROLE_TO_STAFF_ID, roleLabelKey } from "../constants";
import { WeeklyHoursCard } from "./WeeklyHoursCard";
import { ClockRecordsTable } from "./ClockRecordsTable";
import { InfoItem } from "./shared";

export function StaffDetail({ staffId, initialData, onBack }: {
  staffId: number;
  initialData: StaffMember;
  onBack: () => void;
}) {
  const { t } = useI18n();
  const { role } = useRole();
  const qc = useQueryClient();
  const editorId = ROLE_TO_STAFF_ID[role] ?? 5;

  const { data: staffDetail } = useQuery({
    queryKey: ["/api/staff/detail", staffId],
    queryFn: async () => {
      const res = await fetch(`/api/staff/${staffId}`);
      return res.json();
    },
  });

  const staff = staffDetail ?? initialData;
  const currentRole = staffDetail?.role ?? initialData.role;
  const [selectedRole, setSelectedRole] = useState<string>(initialData.role);
  const isDirty = selectedRole !== currentRole;

  const roleUpdate = useMutation({
    mutationFn: async () => {
      const res = await fetch(`/api/staff/${staffId}/role`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role: selectedRole }),
      });
      if (!res.ok) throw new Error("failed");
      return res.json();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["/api/staff/detail", staffId] });
      qc.invalidateQueries({ queryKey: ["/api/staff"] });
      toast({ title: t("staff.role_updated") });
    },
    onError: () => toast({ title: t("staff.role_update_failed"), variant: "destructive" }),
  });

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="sticky top-0 bg-background/95 backdrop-blur border-b border-border px-4 py-3 flex items-center gap-3 z-10">
        <button
          onClick={onBack}
          className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-accent transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <span className="text-sm font-semibold text-foreground">{t("staff.profile")}</span>
      </div>

      <div className="px-4 md:px-6 py-5 max-w-3xl space-y-6">
        {/* Hero */}
        <div className="flex items-center gap-4">
          <Avatar firstName={staff.firstName} lastName={staff.lastName} size="lg" colorIndex={staffId - 1} />
          <div>
            <div className="text-xl font-semibold text-foreground" style={{ fontFamily: "Fraunces, serif" }}>
              {staff.firstName} {staff.lastName}
            </div>
            <div className="text-sm text-muted-foreground mt-0.5">
              {t(roleLabelKey(staff.role))}
              {staff.classroomName && ` · ${staff.classroomName}`}
            </div>
            <div className="mt-1.5">
              <StatusBadge status={staff.isClockedIn ? "clocked_in" : "clocked_out"} />
            </div>
          </div>
        </div>

        {/* Contact */}
        <section>
          <h3 className="text-xs font-bold text-primary uppercase tracking-wider mb-2">{t("staff.contact")}</h3>
          <div className="bg-card border border-card-border rounded-2xl p-4 grid grid-cols-2 gap-4">
            <InfoItem label={t("staff.email")}      value={staff.email} />
            <InfoItem label={t("staff.phone")}      value={staff.phone} />
            <InfoItem label={t("staff.start_date")} value={fmtDate(staff.startDate)} />
          </div>
        </section>

        {/* Role editor */}
        <section>
          <h3 className="text-xs font-bold text-primary uppercase tracking-wider mb-2">{t("staff.role_label")}</h3>
          <div className="bg-card border border-card-border rounded-2xl p-4 flex items-center gap-3">
            <select
              value={selectedRole}
              onChange={(e) => setSelectedRole(e.target.value)}
              className="flex-1 bg-muted border border-border rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
            >
              {ROLE_VALUES.map((r) => (
                <option key={r} value={r}>{t(roleLabelKey(r))}</option>
              ))}
            </select>
            {isDirty && (
              <button
                onClick={() => roleUpdate.mutate()}
                disabled={roleUpdate.isPending}
                className="px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 disabled:opacity-60 transition-colors whitespace-nowrap"
              >
                {t("staff.update_role")}
              </button>
            )}
          </div>
        </section>

        <WeeklyHoursCard staffId={staffId} />
        <ClockRecordsTable staffId={staffId} editorId={editorId} />
      </div>
    </div>
  );
}
