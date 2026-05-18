import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { fmtDate, fmtTimestampFull, today } from "@/lib/fmt";
import { StatusBadge } from "@/components/StatusBadge";
import { Avatar } from "@/components/Avatar";
import { Search, ChevronRight, ArrowLeft, Pencil, Check, X, Plus } from "lucide-react";
import { EmptyState } from "@/components/EmptyState";
import { useI18n } from "@/lib/i18n";
import { toast } from "@/hooks/use-toast";
import { useRole } from "@/lib/role";
import type {
  StaffMember,
  Classroom,
  ClockRecord,
  HoursSummary,
  HoursSummaryDailyBreakdownItem,
  HoursSummaryPreviousWeeksItem,
  CreateStaffBody,
  CreateStaffBodyRole,
} from "@workspace/api-client-react";

/* ── Role helpers ──────────────────────────────────────────────── */

const ROLE_VALUES = ["teacher", "elevated_teacher", "administrator", "super_admin"] as const;

function roleLabelKey(role: string): string {
  return `staff.role.${role}`;
}

const ROLE_TO_STAFF_ID: Record<string, number> = { admin: 5, super_admin: 6 };

/* ── List view ─────────────────────────────────────────────────── */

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
      const today = new Date().toISOString().slice(0, 10);
      const res = await fetch(`/api/staff/clock-records?date=${today}`);
      return res.json() as Promise<ClockRecord[]>;
    },
    refetchInterval: 30000,
  });

  const clockStatusMap = new Map<number, string>();
  clockRecords?.forEach((r: ClockRecord) => {
    const existing = clockStatusMap.get(r.staffId);
    if (!existing || r.clockIn > existing) {
      clockStatusMap.set(r.staffId, r.clockOut ? "clocked_out" : "clocked_in");
    }
  });

  const filtered = (staff ?? []).filter((s: StaffMember) =>
    `${s.firstName} ${s.lastName}`.toLowerCase().includes(search.toLowerCase())
  );

  const clockedInCount = filtered.filter((s: StaffMember) => clockStatusMap.get(s.id) === "clocked_in").length;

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

      {/* FAB */}
      <button
        onClick={() => setShowNewForm(true)}
        aria-label={t("staff.add_staff")}
        className="fixed bottom-6 right-6 z-20 w-14 h-14 rounded-full bg-primary text-primary-foreground shadow-xl hover:bg-primary/90 active:scale-95 transition-all flex items-center justify-center"
      >
        <Plus className="w-6 h-6" />
      </button>

      {showNewForm && (
        <NewStaffSheet
          classrooms={classrooms ?? []}
          onClose={() => setShowNewForm(false)}
        />
      )}
    </div>
  );
}

/* ── Staff detail view ─────────────────────────────────────────── */

function StaffDetail({
  staffId,
  initialData,
  onBack,
}: {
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
  const [selectedRole, setSelectedRole] = useState<string>(initialData.role);
  const currentRole = staffDetail?.role ?? initialData.role;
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
      {/* Sticky header */}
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
          <Avatar
            firstName={staff.firstName}
            lastName={staff.lastName}
            size="lg"
            colorIndex={staffId - 1}
          />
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
          <h3 className="text-xs font-bold text-primary uppercase tracking-wider mb-2">
            {t("staff.contact")}
          </h3>
          <div className="bg-card border border-card-border rounded-2xl p-4 grid grid-cols-2 gap-4">
            <InfoItem label={t("staff.email")} value={staff.email} />
            <InfoItem label={t("staff.phone")} value={staff.phone} />
            <InfoItem label={t("staff.start_date")} value={fmtDate(staff.startDate)} />
          </div>
        </section>

        {/* Role editor */}
        <section>
          <h3 className="text-xs font-bold text-primary uppercase tracking-wider mb-2">
            {t("staff.role_label")}
          </h3>
          <div className="bg-card border border-card-border rounded-2xl p-4 flex items-center gap-3">
            <select
              value={selectedRole}
              onChange={(e) => setSelectedRole(e.target.value)}
              className="flex-1 bg-muted border border-border rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
            >
              {ROLE_VALUES.map((r) => (
                <option key={r} value={r}>
                  {t(roleLabelKey(r))}
                </option>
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

        {/* Weekly hours */}
        <WeeklyHoursCard staffId={staffId} />

        {/* Clock records */}
        <ClockRecordsTable staffId={staffId} editorId={editorId} />
      </div>
    </div>
  );
}

/* ── Weekly hours card ─────────────────────────────────────────── */

function WeeklyHoursCard({ staffId }: { staffId: number }) {
  const { t } = useI18n();

  const { data: hours, isLoading } = useQuery({
    queryKey: ["/api/staff/hours", staffId],
    queryFn: async () => {
      const res = await fetch(`/api/staff/${staffId}/hours`);
      return res.json() as Promise<HoursSummary>;
    },
  });

  if (isLoading) {
    return (
      <section>
        <h3 className="text-xs font-bold text-primary uppercase tracking-wider mb-2">
          {t("staff.weekly_hours")}
        </h3>
        <div className="bg-card border border-card-border rounded-2xl h-36 animate-pulse" />
      </section>
    );
  }

  if (!hours) return null;

  const { currentWeekHours, dailyBreakdown, previousWeeks } = hours;
  const maxHours = Math.max(...(dailyBreakdown ?? []).map((d: HoursSummaryDailyBreakdownItem) => d.hours), 0.5);
  const totalMins = Math.round(currentWeekHours * 60);
  const h = Math.floor(totalMins / 60);
  const m = totalMins % 60;
  const DAY_LABELS = ["M", "T", "W", "T", "F", "S", "S"];
  const todayStr = new Date().toISOString().slice(0, 10);

  return (
    <section>
      <h3 className="text-xs font-bold text-primary uppercase tracking-wider mb-2">
        {t("staff.weekly_hours")}
      </h3>
      <div className="bg-card border border-card-border rounded-2xl p-4 space-y-4">
        {/* Current week total + bars */}
        <div>
          <div className="text-xs text-muted-foreground mb-1">{t("staff.current_week")}</div>
          <div className="flex items-baseline gap-1">
            <span className="text-3xl font-bold text-foreground">{h}</span>
            <span className="text-base text-muted-foreground">h</span>
            <span className="text-3xl font-bold text-foreground ml-1">{m}</span>
            <span className="text-base text-muted-foreground">m</span>
          </div>

          {/* 7-day bar chart */}
          <div className="flex items-end gap-1.5 mt-4 h-14">
            {(dailyBreakdown ?? []).map((day: HoursSummaryDailyBreakdownItem, i: number) => {
              const pct = day.hours > 0 ? (day.hours / maxHours) * 100 : 0;
              const isToday = day.date === todayStr;
              return (
                <div key={day.date} className="flex-1 flex flex-col items-center gap-1">
                  <div className="w-full h-10 flex items-end">
                    <div
                      className={`w-full rounded-t transition-all ${isToday ? "bg-primary" : "bg-primary/25"}`}
                      style={{ height: `${Math.max(pct, day.hours > 0 ? 8 : 0)}%` }}
                    />
                  </div>
                  <span className={`text-[10px] leading-none ${isToday ? "font-bold text-primary" : "text-muted-foreground"}`}>
                    {DAY_LABELS[i]}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Previous weeks */}
        {previousWeeks?.some((w: HoursSummaryPreviousWeeksItem) => w.totalHours > 0) && (
          <div className="border-t border-border pt-3">
            <div className="text-xs text-muted-foreground mb-2">{t("staff.prev_weeks")}</div>
            <div className="space-y-1.5">
              {previousWeeks.map((w: HoursSummaryPreviousWeeksItem) => {
                const wh = Math.floor(w.totalHours);
                const wm = Math.round((w.totalHours - wh) * 60);
                return (
                  <div key={w.weekStart} className="flex items-center justify-between">
                    <span className="text-xs text-muted-foreground">
                      {t("staff.week_of", { date: fmtDate(w.weekStart) })}
                    </span>
                    <span className="text-sm font-medium text-foreground">
                      {wh}h {wm > 0 ? `${wm}m` : ""}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

/* ── Clock records table ───────────────────────────────────────── */

function ClockRecordsTable({ staffId, editorId }: { staffId: number; editorId: number }) {
  const { t } = useI18n();
  const qc = useQueryClient();
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editIn, setEditIn] = useState("");
  const [editOut, setEditOut] = useState("");

  const { data: records, isLoading } = useQuery({
    queryKey: ["/api/staff/clock-records", staffId],
    queryFn: async () => {
      const res = await fetch(`/api/staff/${staffId}/clock-records?weeks=4`);
      return res.json() as Promise<ClockRecord[]>;
    },
  });

  const saveRecord = useMutation({
    mutationFn: async (id: number) => {
      const res = await fetch(`/api/clock-records/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clockIn: new Date(editIn).toISOString(),
          clockOut: editOut ? new Date(editOut).toISOString() : null,
          editedById: editorId,
        }),
      });
      if (!res.ok) throw new Error("failed");
      return res.json();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["/api/staff/clock-records", staffId] });
      qc.invalidateQueries({ queryKey: ["/api/staff/hours", staffId] });
      toast({ title: t("staff.record_saved") });
      setEditingId(null);
    },
    onError: () => toast({ title: t("staff.record_save_failed"), variant: "destructive" }),
  });

  function startEdit(r: ClockRecord) {
    setEditingId(r.id);
    setEditIn(toDatetimeLocal(r.clockIn));
    setEditOut(r.clockOut ? toDatetimeLocal(r.clockOut) : "");
  }

  if (isLoading) {
    return (
      <section>
        <h3 className="text-xs font-bold text-primary uppercase tracking-wider mb-2">
          {t("staff.clock_records")}
        </h3>
        <div className="bg-card border border-card-border rounded-2xl h-28 animate-pulse" />
      </section>
    );
  }

  return (
    <section className="pb-8">
      <h3 className="text-xs font-bold text-primary uppercase tracking-wider mb-2">
        {t("staff.clock_records")}
      </h3>

      {!records || records.length === 0 ? (
        <div className="bg-muted rounded-2xl p-4 text-center text-sm text-muted-foreground">
          {t("staff.no_records")}
        </div>
      ) : (
        <div className="bg-card border border-card-border rounded-2xl overflow-hidden">
          {/* Column header */}
          <div className="grid grid-cols-[1fr_1fr_auto_auto] gap-2 px-4 py-2.5 bg-muted border-b border-border text-xs font-semibold text-muted-foreground">
            <span>{t("staff.clock_in")}</span>
            <span>{t("staff.clock_out")}</span>
            <span>{t("staff.duration")}</span>
            <span />
          </div>

          {records.map((r: ClockRecord) => {
            const isEditing = editingId === r.id;
            const durationMins = r.totalHours != null ? Math.round(r.totalHours * 60) : null;

            if (isEditing) {
              return (
                <div key={r.id} className="border-t border-border bg-muted/40 p-3 space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <div className="text-xs text-muted-foreground mb-1">{t("staff.clock_in")}</div>
                      <input
                        type="datetime-local"
                        value={editIn}
                        onChange={(e) => setEditIn(e.target.value)}
                        className="w-full bg-background border border-border rounded-xl px-2.5 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-primary/30"
                      />
                    </div>
                    <div>
                      <div className="text-xs text-muted-foreground mb-1">{t("staff.clock_out")}</div>
                      <input
                        type="datetime-local"
                        value={editOut}
                        onChange={(e) => setEditOut(e.target.value)}
                        className="w-full bg-background border border-border rounded-xl px-2.5 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-primary/30"
                      />
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => saveRecord.mutate(r.id)}
                      disabled={saveRecord.isPending}
                      className="flex-1 py-1.5 bg-primary text-primary-foreground rounded-xl text-xs font-medium hover:bg-primary/90 disabled:opacity-60 flex items-center justify-center gap-1"
                    >
                      <Check className="w-3 h-3" /> {t("common.save")}
                    </button>
                    <button
                      onClick={() => setEditingId(null)}
                      className="flex-1 py-1.5 border border-border rounded-xl text-xs hover:bg-accent transition-colors flex items-center justify-center gap-1"
                    >
                      <X className="w-3 h-3" /> {t("common.cancel")}
                    </button>
                  </div>
                </div>
              );
            }

            return (
              <div
                key={r.id}
                className="grid grid-cols-[1fr_1fr_auto_auto] items-center gap-2 px-4 py-2.5 border-t border-border hover:bg-accent/30 transition-colors"
              >
                <div className="text-xs text-foreground leading-snug">
                  {fmtTimestampFull(r.clockIn)}
                </div>
                <div className="text-xs leading-snug">
                  {r.clockOut ? (
                    <span className="text-foreground">{fmtTimestampFull(r.clockOut)}</span>
                  ) : (
                    <span className="text-amber-600 font-medium">{t("staff.still_clocked_in")}</span>
                  )}
                </div>
                <div className="text-xs text-muted-foreground whitespace-nowrap">
                  {durationMins != null
                    ? `${Math.floor(durationMins / 60)}h ${durationMins % 60}m`
                    : "—"}
                </div>
                <div className="flex items-center gap-1">
                  {r.editedBy && (
                    <span className="text-[10px] text-amber-700 bg-amber-50 border border-amber-200 rounded px-1 py-0.5">
                      {t("staff.edited_badge")}
                    </span>
                  )}
                  <button
                    onClick={() => startEdit(r)}
                    className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-accent text-muted-foreground hover:text-foreground transition-colors"
                    aria-label="Edit record"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

/* ── Add Staff Sheet ───────────────────────────────────────────── */

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-xs font-medium text-muted-foreground mb-1.5">{label}</label>
      {children}
      {error && <p className="text-xs text-destructive mt-1">{error}</p>}
    </div>
  );
}

const INPUT_CLS =
  "w-full bg-muted border border-border rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 placeholder:text-muted-foreground";

function NewStaffSheet({ classrooms, onClose }: { classrooms: Classroom[]; onClose: () => void }) {
  const { t } = useI18n();
  const qc = useQueryClient();

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [role, setRole] = useState<CreateStaffBodyRole>("teacher");
  const [classroomId, setClassroomId] = useState("");
  const [startDate, setStartDate] = useState(today());
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose]);

  const mutation = useMutation({
    mutationFn: async (body: CreateStaffBody) => {
      const res = await fetch("/api/staff", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["/api/staff"] });
      toast({ title: t("staff.toast_added") });
      onClose();
    },
    onError: () => {
      toast({ title: t("staff.toast_add_failed"), variant: "destructive" });
    },
  });

  function validate() {
    const errs: Record<string, string> = {};
    if (!firstName.trim()) errs.firstName = t("staff.err_first_name");
    if (!lastName.trim()) errs.lastName = t("staff.err_last_name");
    if (!email.trim() || !/\S+@\S+\.\S+/.test(email)) errs.email = t("staff.err_email");
    if (!phone.trim()) errs.phone = t("staff.err_phone");
    if (!startDate) errs.startDate = t("staff.err_start_date");
    setErrors(errs);
    return Object.keys(errs).length === 0;
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!validate()) return;
    mutation.mutate({
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      email: email.trim(),
      phone: phone.trim(),
      role,
      classroomId: classroomId ? parseInt(classroomId, 10) : null,
      startDate,
    });
  }

  return (
    <div className="fixed inset-0 z-30 flex flex-col justify-end">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/40 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Sheet */}
      <div className="relative bg-background rounded-t-3xl shadow-2xl max-h-[92dvh] flex flex-col overflow-hidden">
        {/* Handle + header */}
        <div className="px-5 pt-4 pb-3 border-b border-border shrink-0">
          <div className="w-10 h-1 bg-border rounded-full mx-auto mb-4" />
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-foreground" style={{ fontFamily: "Fraunces, serif" }}>
              {t("staff.new_staff")}
            </h2>
            <button
              onClick={onClose}
              className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-accent transition-colors text-muted-foreground"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable form body */}
        <form onSubmit={handleSubmit} className="overflow-y-auto flex-1 px-5 py-4 space-y-4">
          {/* Name row */}
          <div className="grid grid-cols-2 gap-3">
            <Field label={t("staff.first_name")} error={errors.firstName}>
              <input
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                placeholder="Elena"
                className={INPUT_CLS}
              />
            </Field>
            <Field label={t("staff.last_name")} error={errors.lastName}>
              <input
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                placeholder="Voss"
                className={INPUT_CLS}
              />
            </Field>
          </div>

          {/* Email */}
          <Field label={t("staff.email")} error={errors.email}>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="elena@sunrisemontessori.com"
              className={INPUT_CLS}
            />
          </Field>

          {/* Phone */}
          <Field label={t("staff.phone")} error={errors.phone}>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="(512) 555-0000"
              className={INPUT_CLS}
            />
          </Field>

          {/* Role */}
          <Field label={t("staff.role_label")} error={errors.role}>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as CreateStaffBodyRole)}
              className={INPUT_CLS}
            >
              {ROLE_VALUES.map((r) => (
                <option key={r} value={r}>
                  {t(roleLabelKey(r))}
                </option>
              ))}
            </select>
          </Field>

          {/* Classroom (optional) */}
          <Field label={t("staff.classroom_optional")}>
            <select
              value={classroomId}
              onChange={(e) => setClassroomId(e.target.value)}
              className={INPUT_CLS}
            >
              <option value="">—</option>
              {classrooms.map((c: Classroom) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </Field>

          {/* Start date */}
          <Field label={t("staff.start_date")} error={errors.startDate}>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className={INPUT_CLS}
            />
          </Field>

          {/* Submit */}
          <button
            type="submit"
            disabled={mutation.isPending}
            className="w-full py-3 rounded-2xl bg-primary text-primary-foreground font-semibold text-sm hover:bg-primary/90 disabled:opacity-60 transition-colors mt-2"
          >
            {mutation.isPending ? t("common.loading") : t("staff.add_staff")}
          </button>

          <div className="pb-safe h-4" />
        </form>
      </div>
    </div>
  );
}

/* ── Helpers ───────────────────────────────────────────────────── */

function InfoItem({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="text-sm font-medium text-foreground truncate">{value}</div>
    </div>
  );
}

function toDatetimeLocal(isoStr: string): string {
  const d = new Date(isoStr);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
