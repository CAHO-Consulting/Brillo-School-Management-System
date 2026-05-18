import { useQuery } from "@tanstack/react-query";
import { fmtTimestampFull, fmtTimestamp } from "@/lib/fmt";
import { Avatar } from "@/components/Avatar";
import { StatusBadge } from "@/components/StatusBadge";
import { useRole } from "@/lib/role";
import { EmptyState } from "@/components/EmptyState";
import { useI18n } from "@/lib/i18n";
import { Mail, Phone, Calendar } from "lucide-react";
import type { StaffMember, ActivityPost, ClockRecord } from "@workspace/api-client-react";

function msToHours(ms: number): string {
  const h = Math.floor(ms / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  return `${h}h ${m.toString().padStart(2, "0")}m`;
}

const CLASSROOM_IDS: Record<string, number> = { teacher: 1, elevated_teacher: 3 };
const STAFF_IDS: Record<string, number> = { teacher: 1, elevated_teacher: 3 };

export default function TeacherActivity() {
  const { role } = useRole();
  const { t } = useI18n();
  const classroomId = CLASSROOM_IDS[role] ?? 1;
  const staffId = STAFF_IDS[role] ?? 1;

  const today = new Date().toISOString().slice(0, 10);

  const { data: staffList } = useQuery({
    queryKey: ["/api/staff"],
    queryFn: async () => {
      const res = await fetch("/api/staff");
      return res.json() as Promise<StaffMember[]>;
    },
    staleTime: 60000,
  });
  const staffProfile = staffList?.find((s: StaffMember) => s.id === staffId) ?? null;

  const { data: posts, isLoading } = useQuery({
    queryKey: ["/api/activity/classroom", classroomId],
    queryFn: async () => {
      const res = await fetch(`/api/activity/classroom/${classroomId}`);
      return res.json() as Promise<ActivityPost[]>;
    },
  });

  /* ── Hours / Clock queries ───────────────────────────────────── */
  const { data: clockRecords } = useQuery({
    queryKey: ["/api/staff/clock-records", staffId, today],
    queryFn: async () => {
      const res = await fetch(`/api/staff/${staffId}/clock-records?startDate=${today}&endDate=${today}`);
      return res.json() as Promise<ClockRecord[]>;
    },
    refetchInterval: 30000,
  });

  const { data: hoursData } = useQuery({
    queryKey: ["/api/staff/hours", staffId],
    queryFn: async () => {
      const res = await fetch(`/api/staff/${staffId}/hours`);
      return res.json() as Promise<{
        currentWeekHours: number;
        dailyBreakdown: { date: string; hours: number }[];
        previousWeeks: { weekStart: string; totalHours: number }[];
      }>;
    },
  });

  const weekHours = hoursData?.currentWeekHours ?? 0;
  const weekH = Math.floor(weekHours);
  const weekM = Math.round((weekHours - weekH) * 60);

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="px-4 md:px-6 py-4 md:py-6 max-w-4xl space-y-6">

        {/* ── Teacher profile card ────────────────────────────────── */}
        {staffProfile && <TeacherProfileCard staff={staffProfile} />}

        {/* ── Activity feed ───────────────────────────────────────── */}
        <div>
          <h2 className="text-xs font-bold text-primary uppercase tracking-wider mb-4">{t("activity.title")}</h2>
          {isLoading ? (
            <div className="space-y-3">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="bg-card border border-card-border rounded-2xl p-4 animate-pulse h-24" />
              ))}
            </div>
          ) : posts && posts.length > 0 ? (
            <div className="space-y-3">
              {posts.map((p: ActivityPost, i: number) => (
                <PostCard key={p.id} post={p} colorIndex={i} />
              ))}
            </div>
          ) : (
            <EmptyState type="activity" message={t("activity.no_posts")} />
          )}
        </div>

        {/* ── Hours section ───────────────────────────────────────── */}
        <div>
          <h2 className="text-xs font-bold text-primary uppercase tracking-wider mb-3">{t("profile.your_hours")}</h2>
          <HoursSection
            weekH={weekH}
            weekM={weekM}
            dailyBreakdown={hoursData?.dailyBreakdown ?? []}
            previousWeeks={hoursData?.previousWeeks ?? []}
            clockRecords={clockRecords ?? []}
          />
        </div>
      </div>
    </div>
  );
}

/* ── Teacher Profile Card ───────────────────────────────────────── */

const ROLE_LABEL_KEYS: Record<string, string> = {
  teacher: "staff.role.teacher",
  elevated_teacher: "staff.role.elevated_teacher",
  administrator: "staff.role.admin",
  super_admin: "staff.role.super_admin",
};

function fmtStartDate(iso: string | null): string {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString(undefined, { month: "short", year: "numeric" });
}

function TeacherProfileCard({ staff }: { staff: StaffMember }) {
  const { t } = useI18n();
  const roleKey = ROLE_LABEL_KEYS[staff.role] ?? "staff.role.teacher";
  return (
    <div className="bg-card border border-card-border rounded-2xl p-5 shadow-xs">
      {/* Avatar + name */}
      <div className="flex items-center gap-4 mb-4">
        <div className="shrink-0">
          <Avatar firstName={staff.firstName} lastName={staff.lastName} size="lg" colorIndex={staff.id} />
        </div>
        <div className="min-w-0">
          <div
            className="text-xl font-bold text-foreground leading-tight truncate"
            style={{ fontFamily: "Fraunces, serif" }}
          >
            {staff.firstName} {staff.lastName}
          </div>
          <div className="flex items-center gap-2 mt-1 flex-wrap">
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-primary/10 text-primary">
              {t(roleKey)}
            </span>
            {staff.classroomName && (
              <span className="text-xs text-muted-foreground font-medium">
                · {staff.classroomName}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Divider */}
      <div className="border-t border-border mb-4" />

      {/* Contact rows */}
      <div className="space-y-2.5">
        {staff.email && (
          <a
            href={`mailto:${staff.email}`}
            className="flex items-center gap-3 group"
          >
            <div className="w-8 h-8 rounded-xl bg-muted flex items-center justify-center shrink-0">
              <Mail className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-colors" />
            </div>
            <span className="text-sm text-foreground group-hover:text-primary transition-colors truncate">
              {staff.email}
            </span>
          </a>
        )}
        {staff.phone && (
          <a
            href={`tel:${staff.phone}`}
            className="flex items-center gap-3 group"
          >
            <div className="w-8 h-8 rounded-xl bg-muted flex items-center justify-center shrink-0">
              <Phone className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-colors" />
            </div>
            <span className="text-sm text-foreground group-hover:text-primary transition-colors">
              {staff.phone}
            </span>
          </a>
        )}
        {staff.startDate && (
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-muted flex items-center justify-center shrink-0">
              <Calendar className="w-4 h-4 text-muted-foreground" />
            </div>
            <span className="text-sm text-muted-foreground">
              {t("profile.since", { date: fmtStartDate(staff.startDate) })}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

/* ── Hours Section ─────────────────────────────────────────────── */

const DAY_LABELS = ["M", "T", "W", "T", "F", "S", "S"];
const STANDARD_HOURS = 8;

function fmtWeekRange(isoDate: string): string {
  const start = new Date(isoDate + "T12:00:00");
  const end = new Date(start);
  end.setDate(start.getDate() + 6);
  const opts: Intl.DateTimeFormatOptions = { month: "short", day: "numeric" };
  return `${start.toLocaleDateString(undefined, opts)} – ${end.toLocaleDateString(undefined, opts)}`;
}

function hoursLabel(h: number): string {
  const wh = Math.floor(h);
  const wm = Math.round((h - wh) * 60);
  return `${wh}h${wm > 0 ? ` ${wm.toString().padStart(2, "0")}m` : ""}`;
}

function HoursSection({
  weekH, weekM, dailyBreakdown, previousWeeks, clockRecords,
}: {
  weekH: number; weekM: number;
  dailyBreakdown: { date: string; hours: number }[];
  previousWeeks: { weekStart: string; totalHours: number }[];
  clockRecords: ClockRecord[];
}) {
  const { t } = useI18n();

  // Current week date range from dailyBreakdown[0]
  const weekRangeLabel = dailyBreakdown.length > 0 ? fmtWeekRange(dailyBreakdown[0].date) : "";

  // Today's ISO date
  const todayISO = new Date().toISOString().slice(0, 10);

  // Bar chart scaling — cap at STANDARD_HOURS, but show overflow
  const maxH = Math.max(...dailyBreakdown.map((d) => d.hours), STANDARD_HOURS * 0.5, 1);
  const capH = Math.max(maxH, STANDARD_HOURS);

  return (
    <div className="space-y-3">

      {/* ── Weekly total + bar chart ──────────────────────────── */}
      <div className="bg-card border border-card-border rounded-2xl p-4">
        {/* Header row */}
        <div className="flex items-end justify-between mb-4">
          <div>
            <div className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
              {t("hours.this_week")}
            </div>
            <div className="text-3xl font-bold text-foreground leading-none mt-1" style={{ fontFamily: "Fraunces, serif" }}>
              {weekH}h {weekM.toString().padStart(2, "0")}m
            </div>
            {weekRangeLabel && (
              <div className="text-xs text-muted-foreground mt-1">{weekRangeLabel}</div>
            )}
          </div>
          {/* Goal badge */}
          <div className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
            weekH >= STANDARD_HOURS * 5
              ? "bg-secondary/15 text-secondary"
              : "bg-muted text-muted-foreground"
          }`}>
            {`${Math.min(Math.round((weekH * 60 + weekM) / (STANDARD_HOURS * 5 * 60) * 100), 100)}% ${t("hours.of_goal")}`}
          </div>
        </div>

        {/* Bar chart */}
        {dailyBreakdown.length > 0 && (
          <div className="flex items-end justify-between gap-1" style={{ height: 72 }}>
            {dailyBreakdown.map((day, i) => {
              const isToday = day.date === todayISO;
              const isFuture = day.date > todayISO;
              const pct = Math.min((day.hours / capH) * 100, 100);
              const hasHours = day.hours > 0;
              return (
                <div key={day.date} className="flex-1 flex flex-col items-center gap-1 h-full">
                  {/* Bar */}
                  <div className="flex-1 w-full flex items-end">
                    <div className="w-full rounded-t-md relative overflow-hidden"
                      style={{ height: `${Math.max(pct, hasHours ? 4 : 0)}%` }}>
                      <div className={`absolute inset-0 rounded-t-md transition-all ${
                        isToday
                          ? "bg-secondary"
                          : isFuture || !hasHours
                          ? "bg-border"
                          : "bg-primary/70"
                      }`} />
                    </div>
                  </div>
                  {/* Day label */}
                  <div className={`text-[10px] font-bold ${isToday ? "text-secondary" : "text-muted-foreground"}`}>
                    {DAY_LABELS[i]}
                  </div>
                  {/* Hours label */}
                  <div className={`text-[9px] tabular-nums leading-none ${
                    hasHours ? "text-foreground/70" : "text-transparent"
                  }`}>
                    {day.hours > 0 ? `${Math.floor(day.hours)}h` : "·"}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* 8h reference line label */}
        <div className="mt-1 flex justify-end">
          <span className="text-[9px] text-muted-foreground">{t("hours.daily_goal", { h: STANDARD_HOURS })}</span>
        </div>
      </div>

      {/* ── Today's clock records ────────────────────────────────── */}
      {clockRecords.length > 0 && (
        <div>
          <h3 className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider mb-2">
            {t("clock.todays_records")}
          </h3>
          <div className="space-y-2">
            {clockRecords.map((r: ClockRecord) => (
              <div key={r.id} className="bg-card border border-card-border rounded-2xl p-4 shadow-xs">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-sm font-semibold text-foreground">
                      {fmtTimestamp(r.clockIn)}
                      {r.clockOut && ` — ${fmtTimestamp(r.clockOut)}`}
                    </div>
                    <div className="text-xs text-muted-foreground mt-0.5">
                      {r.clockOut
                        ? msToHours(new Date(r.clockOut).getTime() - new Date(r.clockIn).getTime())
                        : t("clock.in_progress")}
                    </div>
                  </div>
                  <StatusBadge status={r.clockOut ? "clocked_out" : "clocked_in"} />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Previous 4 weeks ─────────────────────────────────────── */}
      {previousWeeks.length > 0 && (
        <div>
          <h3 className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider mb-2">
            {t("hours.prev_weeks")}
          </h3>
          <div className="space-y-2">
            {previousWeeks.map((w) => {
              const fullWeekHours = STANDARD_HOURS * 5;
              const pct = Math.min((w.totalHours / fullWeekHours) * 100, 100);
              const label = hoursLabel(w.totalHours);
              const range = fmtWeekRange(w.weekStart);
              return (
                <div key={w.weekStart} className="bg-card border border-card-border rounded-2xl p-4 shadow-xs">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-medium text-muted-foreground">{range}</span>
                    <span className="text-sm font-bold text-foreground" style={{ fontFamily: "Fraunces, serif" }}>
                      {label}
                    </span>
                  </div>
                  {/* Mini progress bar */}
                  <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${pct >= 100 ? "bg-secondary" : "bg-primary/60"}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <div className="text-[10px] text-muted-foreground mt-1">
                    {pct >= 100
                      ? t("hours.full_week")
                      : t("hours.of_40h", { pct: Math.round(pct) })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

function PostCard({ post, colorIndex }: { post: ActivityPost; colorIndex: number }) {
  const { t } = useI18n();
  const parts = (post.staffName as string)?.split(" ") ?? ["?", "?"];
  const count = post.studentIds?.length ?? 0;
  return (
    <div className="bg-card border border-card-border rounded-2xl p-4 shadow-sm">
      <div className="flex items-start gap-3">
        <Avatar firstName={parts[0]} lastName={parts[1] ?? "?"} colorIndex={colorIndex} />
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-bold text-foreground">{post.staffName}</span>
            <span className="text-xs text-muted-foreground">{fmtTimestampFull(post.createdAt)}</span>
          </div>
          <p className="text-sm text-foreground mt-1 leading-relaxed">{post.content}</p>
          {count > 0 && (
            <div className="text-xs text-secondary font-medium mt-2">
              {count === 1
                ? t("activity.students_tagged_one")
                : t("activity.students_tagged_many", { count })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
