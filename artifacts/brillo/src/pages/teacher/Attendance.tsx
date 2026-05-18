import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { fmtTimestamp } from "@/lib/fmt";
import { StatusBadge } from "@/components/StatusBadge";
import { Avatar } from "@/components/Avatar";
import { toast } from "@/hooks/use-toast";
import { CheckCircle, XCircle, UserCheck, Search, LogIn, LogOut } from "lucide-react";
import { useRole } from "@/lib/role";
import { useI18n } from "@/lib/i18n";
import type { ClockRecord, AttendanceRecord } from "@workspace/api-client-react";

// Fields returned by API but not yet documented in the OpenAPI spec
type AttendanceRecordView = AttendanceRecord & { firstName: string; lastName: string };

const CLASSROOM_IDS: Record<string, number> = {
  teacher: 1,
  elevated_teacher: 3,
};

const STAFF_IDS: Record<string, number> = {
  teacher: 1,
  elevated_teacher: 3,
};

const today = new Date().toISOString().slice(0, 10);

function msToHours(ms: number): string {
  const h = Math.floor(ms / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  return `${h}h ${m.toString().padStart(2, "0")}m`;
}

export default function TeacherAttendance() {
  const { role } = useRole();
  const { t } = useI18n();
  const classroomId = CLASSROOM_IDS[role] ?? 1;
  const staffId = STAFF_IDS[role] ?? 1;
  const [search, setSearch] = useState("");
  const qc = useQueryClient();

  /* ── Clock data ──────────────────────────────────────────────── */
  const { data: clockRecords } = useQuery({
    queryKey: ["/api/staff/clock-records", staffId, today],
    queryFn: async () => {
      const res = await fetch(`/api/staff/${staffId}/clock-records?startDate=${today}&endDate=${today}`);
      return res.json() as Promise<ClockRecord[]>;
    },
    refetchInterval: 30000,
  });

  const clockIn = useMutation({
    mutationFn: async () => {
      const res = await fetch(`/api/staff/${staffId}/clock-in`, { method: "POST" });
      if (!res.ok) throw new Error("Clock-in failed");
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["/api/staff/clock-records", staffId, today] });
      toast({ title: t("clock.toast_clocked_in") });
    },
    onError: () => toast({ title: t("clock.toast_clockin_failed"), variant: "destructive" }),
  });

  const clockOutMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch(`/api/staff/${staffId}/clock-out`, { method: "POST" });
      if (!res.ok) throw new Error("Clock-out failed");
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["/api/staff/clock-records", staffId, today] });
      toast({ title: t("clock.toast_clocked_out") });
    },
    onError: () => toast({ title: t("clock.toast_clockout_failed"), variant: "destructive" }),
  });

  const activeRecord = clockRecords?.find((r: ClockRecord) => r.clockIn && !r.clockOut);
  const isClockedIn = !!activeRecord;
  const elapsedMs = activeRecord?.clockIn
    ? new Date().getTime() - new Date(activeRecord.clockIn).getTime()
    : 0;

  /* ── Attendance data ─────────────────────────────────────────── */
  const { data: records, isLoading } = useQuery({
    queryKey: ["/api/attendance/classroom", classroomId, today],
    queryFn: async () => {
      const res = await fetch(`/api/attendance/classroom/${classroomId}?date=${today}`);
      return res.json() as Promise<AttendanceRecordView[]>;
    },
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
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["/api/attendance/classroom", classroomId, today] });
      toast({ title: t("attendance.toast_checked_in") });
    },
    onError: () => toast({ title: t("attendance.toast_checkin_failed"), variant: "destructive" }),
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
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["/api/attendance/classroom", classroomId, today] });
      toast({ title: t("attendance.toast_checked_out") });
    },
    onError: () => toast({ title: t("attendance.toast_checkout_failed"), variant: "destructive" }),
  });

  const filtered = (records ?? []).filter((r: AttendanceRecordView) =>
    `${r.firstName} ${r.lastName}`.toLowerCase().includes(search.toLowerCase())
  );

  const checkedIn = filtered.filter((r: AttendanceRecordView) => r.checkInTime && !r.checkOutTime);
  const notYet    = filtered.filter((r: AttendanceRecordView) => !r.checkInTime);
  const departed  = filtered.filter((r: AttendanceRecordView) => r.checkOutTime);

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="px-4 md:px-6 py-4 md:py-6 max-w-5xl space-y-4">

        {/* ── Shift status chip ────────────────────────────────────── */}
        {isClockedIn && (
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-secondary animate-pulse shrink-0" />
            <span className="text-xs font-semibold text-secondary">
              {t("my_room.your_shift")} · {msToHours(elapsedMs)}
            </span>
          </div>
        )}

        {/* ── Stat pills ──────────────────────────────────────────── */}
        <div className="grid grid-cols-3 gap-2 md:gap-3">
          <StatPill label={t("attendance.present")}     value={checkedIn.length} color="bg-secondary/15 text-secondary" />
          <StatPill label={t("attendance.not_arrived")} value={notYet.length}    color="bg-amber-100 text-amber-700" />
          <StatPill label={t("attendance.departed")}    value={departed.length}  color="bg-muted text-muted-foreground" />
        </div>

        {/* ── Search ──────────────────────────────────────────────── */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t("attendance.search")}
            className="w-full bg-muted border border-border rounded-2xl pl-9 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
          />
        </div>

        {/* ── Student cards ────────────────────────────────────────── */}
        {isLoading ? (
          <div className="space-y-3">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="bg-card border border-card-border rounded-2xl p-4 animate-pulse h-20" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {filtered.map((record: AttendanceRecordView, i: number) => (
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

      {/* ── Clock FAB ─────────────────────────────────────────────── */}
      <button
        onClick={() => isClockedIn ? clockOutMutation.mutate() : clockIn.mutate()}
        disabled={clockIn.isPending || clockOutMutation.isPending}
        className={`fixed bottom-24 right-5 z-30 flex items-center gap-2 rounded-full shadow-lg active:scale-95 transition-transform disabled:opacity-50 ${
          isClockedIn
            ? "bg-foreground text-background px-5 py-3"
            : "bg-secondary text-secondary-foreground px-5 py-3"
        }`}
      >
        {isClockedIn ? <LogOut className="w-5 h-5" /> : <LogIn className="w-5 h-5" />}
        <span className="text-sm font-semibold">
          {isClockedIn ? t("clock.btn_clock_out") : t("clock.btn_clock_in")}
        </span>
      </button>
    </div>
  );
}

/* ── Sub-components ───────────────────────────────────────────────── */

function StatPill({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className={`rounded-2xl px-3 py-2.5 text-center ${color}`}>
      <div className="text-xl font-bold" style={{ fontFamily: "Fraunces, serif" }}>{value}</div>
      <div className="text-xs font-medium mt-0.5">{label}</div>
    </div>
  );
}

function AttendanceCard({ record, colorIndex, onCheckIn, onCheckOut, isPending }: {
  record: AttendanceRecordView; colorIndex: number; onCheckIn: () => void; onCheckOut: () => void; isPending: boolean;
}) {
  const { t } = useI18n();
  const status = record.checkOutTime ? "checked_out" : record.checkInTime ? "checked_in" : "absent";

  return (
    <div className="bg-card border border-card-border rounded-2xl p-4 shadow-xs">
      <div className="flex items-center gap-3">
        <Avatar firstName={record.firstName} lastName={record.lastName} colorIndex={colorIndex} />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-sm font-semibold text-foreground">{record.firstName} {record.lastName}</span>
            <StatusBadge status={status} />
          </div>
          <div className="text-xs text-muted-foreground mt-0.5">
            {record.checkInTime && (
              <span>{t("attendance.in", { time: fmtTimestamp(record.checkInTime) })}</span>
            )}
            {record.checkOutTime && (
              <span> · {t("attendance.out", { time: fmtTimestamp(record.checkOutTime) })}</span>
            )}
            {!record.checkInTime && <span>{t("attendance.not_yet_arrived")}</span>}
          </div>
        </div>
        <div className="flex flex-col gap-1 shrink-0">
          {!record.checkInTime && (
            <button
              onClick={onCheckIn}
              disabled={isPending}
              className="flex items-center gap-1 px-3 py-1.5 bg-secondary text-secondary-foreground rounded-full text-xs font-medium disabled:opacity-50"
            >
              <UserCheck className="w-3.5 h-3.5" />
              {t("attendance.btn_in")}
            </button>
          )}
          {record.checkInTime && !record.checkOutTime && (
            <button
              onClick={onCheckOut}
              disabled={isPending}
              className="flex items-center gap-1 px-3 py-1.5 bg-muted text-muted-foreground rounded-full text-xs font-medium disabled:opacity-50"
            >
              <XCircle className="w-3.5 h-3.5" />
              {t("attendance.btn_out")}
            </button>
          )}
          {record.checkOutTime && (
            <CheckCircle className="w-5 h-5 text-muted-foreground" />
          )}
        </div>
      </div>
    </div>
  );
}
