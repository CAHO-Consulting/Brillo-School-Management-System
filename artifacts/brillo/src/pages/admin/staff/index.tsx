import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Avatar } from "@/components/Avatar";
import { StatusBadge } from "@/components/StatusBadge";
import { Search, ChevronRight, Plus } from "lucide-react";
import { EmptyState } from "@/components/EmptyState";
import { useI18n } from "@/lib/i18n";
import type { StaffMember, Classroom, ClockRecord } from "@workspace/api-client-react";
import { roleLabelKey } from "./constants";
import { buildClockStatusMap } from "./helpers";
import { StaffDetail } from "./components/StaffDetail";
import { NewStaffSheet } from "./components/NewStaffSheet";

export default function AdminStaff() {
  const { t } = useI18n();
  const [search, setSearch] = useState("");
  const [selectedStaff, setSelectedStaff] = useState<StaffMember | null>(null);
  const [showNewForm, setShowNewForm] = useState(false);

  const { data: staff, isLoading } = useQuery({
    queryKey: ["/api/staff"],
    queryFn: async () => {
      const res = await fetch("/api/staff");
      return res.json() as Promise<StaffMember[]>;
    },
  });

  const { data: classrooms } = useQuery({
    queryKey: ["/api/classrooms"],
    queryFn: async () => {
      const res = await fetch("/api/classrooms");
      return res.json() as Promise<Classroom[]>;
    },
  });

  const { data: clockRecords } = useQuery({
    queryKey: ["/api/staff/clock-records/today"],
    queryFn: async () => {
      const date = new Date().toISOString().slice(0, 10);
      const res = await fetch(`/api/staff/clock-records?date=${date}`);
      return res.json() as Promise<ClockRecord[]>;
    },
    refetchInterval: 30000,
  });

  const clockStatusMap = buildClockStatusMap(clockRecords ?? []);

  const filtered = (staff ?? []).filter((s: StaffMember) =>
    `${s.firstName} ${s.lastName}`.toLowerCase().includes(search.toLowerCase())
  );

  const clockedInCount = filtered.filter((s) => clockStatusMap.get(s.id) === "clocked_in").length;

  if (selectedStaff) {
    return (
      <StaffDetail
        staffId={selectedStaff.id}
        initialData={selectedStaff}
        onBack={() => setSelectedStaff(null)}
      />
    );
  }

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="px-4 md:px-6 py-4 md:py-6 max-w-6xl">
        <div className="relative mb-4">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t("staff.search")}
            className="w-full bg-muted border border-border rounded-2xl pl-9 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
          />
        </div>

        <div className="flex items-center justify-between mb-3">
          <span className="text-xs text-muted-foreground">
            {t("staff.clocked_in_count", { count: clockedInCount, total: filtered.length })}
          </span>
        </div>

        {isLoading ? (
          <div className="space-y-2">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="bg-card border border-card-border rounded-2xl p-4 animate-pulse h-20" />
            ))}
          </div>
        ) : filtered.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {filtered.map((member: StaffMember, i: number) => (
              <button
                key={member.id}
                onClick={() => setSelectedStaff(member)}
                className="w-full bg-card border border-card-border rounded-2xl p-4 shadow-xs hover:bg-accent transition-colors text-left"
              >
                <div className="flex items-center gap-3">
                  <Avatar firstName={member.firstName} lastName={member.lastName} colorIndex={i} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-semibold text-foreground">
                        {member.firstName} {member.lastName}
                      </span>
                      <StatusBadge status={clockStatusMap.get(member.id) ?? "clocked_out"} />
                    </div>
                    <div className="text-xs text-muted-foreground mt-0.5">
                      {t(roleLabelKey(member.role))}
                      {member.classroomName && ` · ${member.classroomName}`}
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />
                </div>
              </button>
            ))}
          </div>
        ) : (
          <EmptyState type="staff" message={t("staff.no_staff")} />
        )}
      </div>

      <button
        onClick={() => setShowNewForm(true)}
        aria-label={t("staff.add_staff")}
        className="fixed bottom-6 right-6 z-20 w-14 h-14 rounded-full bg-primary text-primary-foreground shadow-xl hover:bg-primary/90 active:scale-95 transition-all flex items-center justify-center"
      >
        <Plus className="w-6 h-6" />
      </button>

      {showNewForm && (
        <NewStaffSheet classrooms={classrooms ?? []} onClose={() => setShowNewForm(false)} />
      )}
    </div>
  );
}
