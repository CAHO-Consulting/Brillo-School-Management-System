import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useRole } from "@/lib/role";
import { useI18n } from "@/lib/i18n";
import { toast } from "@/hooks/use-toast";
import { Search } from "lucide-react";
import type { ClockRecord, AttendanceRecord } from "@workspace/api-client-react";
import { CLASSROOM_IDS, STAFF_IDS } from "../constants";
import { StatPill } from "./components/StatPill";
import { AttendanceCard } from "./components/AttendanceCard";
import { ClockFab } from "./components/ClockFab";

const today = new Date().toISOString().slice(0, 10);

export default function TeacherAttendance() {
  const { role } = useRole();
  const { t }    = useI18n();
  const qc       = useQueryClient();
  const classroomId = CLASSROOM_IDS[role] ?? 1;
  const staffId     = STAFF_IDS[role] ?? 1;
  const [search, setSearch] = useState("");

  /* ── Clock ─────────────────────────────────────────────────────── */
  const { data: clockRecords } = useQuery({
    queryKey: ["/api/staff/clock-records", staffId, today],
    queryFn: async () => (await fetch(`/api/staff/${staffId}/clock-records?startDate=${today}&endDate=${today}`)).json() as Promise<ClockRecord[]>,
    refetchInterval: 30000,
  });

  const clockIn = useMutation({
    mutationFn: async () => {
      const res = await fetch(`/api/staff/${staffId}/clock-in`, { method: "POST" });
      if (!res.ok) throw new Error("Clock-in failed");
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["/api/staff/clock-records", staffId, today] }); toast({ title: t("clock.toast_clocked_in") }); },
    onError:   () => toast({ title: t("clock.toast_clockin_failed"), variant: "destructive" }),
  });

  const clockOut = useMutation({
    mutationFn: async () => {
      const res = await fetch(`/api/staff/${staffId}/clock-out`, { method: "POST" });
      if (!res.ok) throw new Error("Clock-out failed");
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["/api/staff/clock-records", staffId, today] }); toast({ title: t("clock.toast_clocked_out") }); },
    onError:   () => toast({ title: t("clock.toast_clockout_failed"), variant: "destructive" }),
  });

  const activeRecord = clockRecords?.find((r: ClockRecord) => r.clockIn && !r.clockOut);
  const isClockedIn  = !!activeRecord;
  const elapsedMs    = activeRecord?.clockIn ? Date.now() - new Date(activeRecord.clockIn).getTime() : 0;

  /* ── Attendance ─────────────────────────────────────────────────── */
  const { data: records, isLoading } = useQuery({
    queryKey: ["/api/attendance/classroom", classroomId, today],
    queryFn: async () => (await fetch(`/api/attendance/classroom/${classroomId}?date=${today}`)).json() as Promise<AttendanceRecord[]>,
    refetchInterval: 15000,
  });

  const checkIn = useMutation({
    mutationFn: async ({ studentId, dropOffPerson }: { studentId: number; dropOffPerson: string }) => {
      const res = await fetch("/api/attendance/check-in", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ studentId, dropOffPerson, staffId }),
      });
      if (!res.ok) throw new Error("Check-in failed");
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["/api/attendance/classroom", classroomId, today] }); toast({ title: t("attendance.toast_checked_in") }); },
    onError:   () => toast({ title: t("attendance.toast_checkin_failed"), variant: "destructive" }),
  });

  const checkOut = useMutation({
    mutationFn: async ({ studentId, pickupPerson }: { studentId: number; pickupPerson: string }) => {
      const res = await fetch("/api/attendance/check-out", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ studentId, pickupPerson, pickupAuthorized: true, staffId }),
      });
      if (!res.ok) throw new Error("Check-out failed");
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["/api/attendance/classroom", classroomId, today] }); toast({ title: t("attendance.toast_checked_out") }); },
    onError:   () => toast({ title: t("attendance.toast_checkout_failed"), variant: "destructive" }),
  });

  const filtered   = (records ?? []).filter((r: AttendanceRecord) => `${r.firstName} ${r.lastName}`.toLowerCase().includes(search.toLowerCase()));
  const checkedIn  = filtered.filter((r: AttendanceRecord) => r.checkInTime && !r.checkOutTime);
  const notYet     = filtered.filter((r: AttendanceRecord) => !r.checkInTime);
  const departed   = filtered.filter((r: AttendanceRecord) => r.checkOutTime);

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="px-4 md:px-6 py-4 md:py-6 max-w-5xl space-y-4">
        <ClockFab
          isClockedIn={isClockedIn}
          elapsedMs={elapsedMs}
          isPending={clockIn.isPending || clockOut.isPending}
          onToggle={() => isClockedIn ? clockOut.mutate() : clockIn.mutate()}
        />

        <div className="grid grid-cols-3 gap-2 md:gap-3">
          <StatPill label={t("attendance.present")}     value={checkedIn.length} color="bg-secondary/15 text-secondary" />
          <StatPill label={t("attendance.not_arrived")} value={notYet.length}    color="bg-amber-100 text-amber-700" />
          <StatPill label={t("attendance.departed")}    value={departed.length}  color="bg-muted text-muted-foreground" />
        </div>

        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t("attendance.search")}
            className="w-full bg-muted border border-border rounded-2xl pl-9 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
          />
        </div>

        {isLoading ? (
          <div className="space-y-3">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="bg-card border border-card-border rounded-2xl p-4 animate-pulse h-20" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {filtered.map((record: AttendanceRecord, i: number) => (
              <AttendanceCard
                key={record.studentId}
                record={record}
                colorIndex={i}
                onCheckIn={() => checkIn.mutate({ studentId: record.studentId, dropOffPerson: "Parent" })}
                onCheckOut={() => checkOut.mutate({ studentId: record.studentId, pickupPerson: "Parent" })}
                isPending={checkIn.isPending || checkOut.isPending}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
