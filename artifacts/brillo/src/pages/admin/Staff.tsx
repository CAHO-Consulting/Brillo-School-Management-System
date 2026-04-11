import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { fmtTimestamp, fmtDate } from "@/lib/fmt";
import { StatusBadge } from "@/components/StatusBadge";
import { Avatar } from "@/components/Avatar";
import { Search, Users } from "lucide-react";

export default function AdminStaff() {
  const [search, setSearch] = useState("");

  const { data: staff, isLoading } = useQuery({
    queryKey: ["/api/staff"],
    queryFn: async () => {
      const res = await fetch("/api/staff");
      return res.json() as Promise<any[]>;
    },
  });

  const { data: clockRecords } = useQuery({
    queryKey: ["/api/staff/clock-records/today"],
    queryFn: async () => {
      const today = new Date().toISOString().slice(0, 10);
      const res = await fetch(`/api/staff/clock-records?date=${today}`);
      return res.json() as Promise<any[]>;
    },
    refetchInterval: 30000,
  });

  const clockStatusMap = new Map<number, string>();
  clockRecords?.forEach((r: any) => {
    const existing = clockStatusMap.get(r.staffId);
    if (!existing || r.clockIn > existing) {
      clockStatusMap.set(r.staffId, r.clockOut ? "clocked_out" : "clocked_in");
    }
  });

  const filtered = (staff ?? []).filter((s: any) =>
    `${s.firstName} ${s.lastName}`.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="px-4 py-4">
        <div className="relative mb-4">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search staff..."
            className="w-full bg-muted border border-border rounded-2xl pl-9 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
          />
        </div>

        <div className="flex items-center justify-between mb-3">
          <span className="text-xs text-muted-foreground">
            {filtered.filter((s: any) => clockStatusMap.get(s.id) === "clocked_in").length} of {filtered.length} clocked in
          </span>
        </div>

        {isLoading ? (
          <div className="space-y-2">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="bg-card border border-card-border rounded-2xl p-4 animate-pulse h-20" />
            ))}
          </div>
        ) : filtered.length > 0 ? (
          <div className="space-y-2">
            {filtered.map((member: any, i: number) => (
              <StaffCard
                key={member.id}
                member={member}
                colorIndex={i}
                clockStatus={clockStatusMap.get(member.id) ?? "clocked_out"}
              />
            ))}
          </div>
        ) : (
          <div className="text-center py-12 text-muted-foreground text-sm">
            <Users className="w-8 h-8 mx-auto mb-2 opacity-30" />
            No staff found
          </div>
        )}
      </div>
    </div>
  );
}

function StaffCard({ member, colorIndex, clockStatus }: { member: any; colorIndex: number; clockStatus: string }) {
  const [expanded, setExpanded] = useState(false);

  const { data: hours } = useQuery({
    queryKey: ["/api/staff/hours", member.id, "week"],
    queryFn: async () => {
      const start = new Date();
      start.setDate(start.getDate() - start.getDay());
      const end = new Date(start);
      end.setDate(start.getDate() + 6);
      const res = await fetch(
        `/api/staff/${member.id}/hours-summary?startDate=${start.toISOString().slice(0, 10)}&endDate=${end.toISOString().slice(0, 10)}`
      );
      return res.json() as Promise<{ totalMinutes: number }>;
    },
    enabled: expanded,
  });

  const roleLabelMap: Record<string, string> = {
    teacher: "Teacher",
    elevated_teacher: "Lead Teacher",
    admin: "Administrator",
    super_admin: "Super Admin",
  };

  return (
    <div className="bg-card border border-card-border rounded-2xl shadow-xs overflow-hidden">
      <button
        className="w-full p-4 text-left hover:bg-accent/50 transition-colors"
        onClick={() => setExpanded((v) => !v)}
      >
        <div className="flex items-center gap-3">
          <Avatar firstName={member.firstName} lastName={member.lastName} colorIndex={colorIndex} />
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-sm font-semibold text-foreground">{member.firstName} {member.lastName}</span>
              <StatusBadge status={clockStatus} />
            </div>
            <div className="text-xs text-muted-foreground mt-0.5">
              {roleLabelMap[member.role] ?? member.role}
              {member.classroomName && ` · ${member.classroomName}`}
            </div>
          </div>
        </div>
      </button>

      {expanded && (
        <div className="px-4 pb-4 pt-0 space-y-2 border-t border-border">
          <div className="grid grid-cols-2 gap-2 pt-3">
            <InfoItem label="Email" value={member.email} />
            <InfoItem label="Phone" value={member.phone} />
            <InfoItem label="Start Date" value={fmtDate(member.startDate)} />
            {hours && (
              <InfoItem
                label="This Week"
                value={`${Math.floor(hours.totalMinutes / 60)}h ${hours.totalMinutes % 60}m`}
              />
            )}
          </div>
          {member.certifications && (
            <div className="text-xs text-muted-foreground">
              <span className="font-medium text-foreground">Certs: </span>{member.certifications}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function InfoItem({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="text-sm font-medium text-foreground truncate">{value}</div>
    </div>
  );
}
