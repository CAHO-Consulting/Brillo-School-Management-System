import { useI18n } from "@/lib/i18n";
import { StatusBadge } from "@/components/StatusBadge";
import { fmtTimestamp } from "@/lib/fmt";
import type { ClockRecord } from "@workspace/api-client-react";
import { DAY_LABELS, STANDARD_HOURS } from "../constants";
import { msToHours, fmtWeekRange, hoursLabel } from "../helpers";

export function HoursSection({ weekH, weekM, dailyBreakdown, previousWeeks, clockRecords }: {
  weekH: number;
  weekM: number;
  dailyBreakdown: { date: string; hours: number }[];
  previousWeeks: { weekStart: string; totalHours: number }[];
  clockRecords: ClockRecord[];
}) {
  const { t } = useI18n();

  const weekRangeLabel = dailyBreakdown.length > 0 ? fmtWeekRange(dailyBreakdown[0].date) : "";
  const todayISO       = new Date().toISOString().slice(0, 10);
  const maxH           = Math.max(...dailyBreakdown.map((d) => d.hours), STANDARD_HOURS * 0.5, 1);
  const capH           = Math.max(maxH, STANDARD_HOURS);

  return (
    <div className="space-y-3">
      {/* Weekly total + bar chart */}
      <div className="bg-card border border-card-border rounded-2xl p-4">
        <div className="flex items-end justify-between mb-4">
          <div>
            <div className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">{t("hours.this_week")}</div>
            <div className="text-3xl font-bold text-foreground leading-none mt-1" style={{ fontFamily: "Fraunces, serif" }}>
              {weekH}h {weekM.toString().padStart(2, "0")}m
            </div>
            {weekRangeLabel && <div className="text-xs text-muted-foreground mt-1">{weekRangeLabel}</div>}
          </div>
          <div className={`text-xs font-semibold px-2.5 py-1 rounded-full ${weekH >= STANDARD_HOURS * 5 ? "bg-secondary/15 text-secondary" : "bg-muted text-muted-foreground"}`}>
            {`${Math.min(Math.round((weekH * 60 + weekM) / (STANDARD_HOURS * 5 * 60) * 100), 100)}% ${t("hours.of_goal")}`}
          </div>
        </div>

        {dailyBreakdown.length > 0 && (
          <div className="flex items-end justify-between gap-1" style={{ height: 72 }}>
            {dailyBreakdown.map((day, i) => {
              const isToday  = day.date === todayISO;
              const isFuture = day.date > todayISO;
              const pct      = Math.min((day.hours / capH) * 100, 100);
              const hasHours = day.hours > 0;
              return (
                <div key={day.date} className="flex-1 flex flex-col items-center gap-1 h-full">
                  <div className="flex-1 w-full flex items-end">
                    <div className="w-full rounded-t-md relative overflow-hidden" style={{ height: `${Math.max(pct, hasHours ? 4 : 0)}%` }}>
                      <div className={`absolute inset-0 rounded-t-md transition-all ${isToday ? "bg-secondary" : isFuture || !hasHours ? "bg-border" : "bg-primary/70"}`} />
                    </div>
                  </div>
                  <div className={`text-[10px] font-bold ${isToday ? "text-secondary" : "text-muted-foreground"}`}>{DAY_LABELS[i]}</div>
                  <div className={`text-[9px] tabular-nums leading-none ${hasHours ? "text-foreground/70" : "text-transparent"}`}>
                    {day.hours > 0 ? `${Math.floor(day.hours)}h` : "·"}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <div className="mt-1 flex justify-end">
          <span className="text-[9px] text-muted-foreground">{t("hours.daily_goal", { h: STANDARD_HOURS })}</span>
        </div>
      </div>

      {/* Today's clock records */}
      {clockRecords.length > 0 && (
        <div>
          <h3 className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider mb-2">{t("clock.todays_records")}</h3>
          <div className="space-y-2">
            {clockRecords.map((r: ClockRecord) => (
              <div key={r.id} className="bg-card border border-card-border rounded-2xl p-4 shadow-xs">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-sm font-semibold text-foreground">
                      {fmtTimestamp(r.clockIn)}{r.clockOut && ` — ${fmtTimestamp(r.clockOut)}`}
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

      {/* Previous 4 weeks */}
      {previousWeeks.length > 0 && (
        <div>
          <h3 className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider mb-2">{t("hours.prev_weeks")}</h3>
          <div className="space-y-2">
            {previousWeeks.map((w) => {
              const fullWeekHours = STANDARD_HOURS * 5;
              const pct   = Math.min((w.totalHours / fullWeekHours) * 100, 100);
              const label = hoursLabel(w.totalHours);
              const range = fmtWeekRange(w.weekStart);
              return (
                <div key={w.weekStart} className="bg-card border border-card-border rounded-2xl p-4 shadow-xs">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-medium text-muted-foreground">{range}</span>
                    <span className="text-sm font-bold text-foreground" style={{ fontFamily: "Fraunces, serif" }}>{label}</span>
                  </div>
                  <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                    <div className={`h-full rounded-full transition-all ${pct >= 100 ? "bg-secondary" : "bg-primary/60"}`} style={{ width: `${pct}%` }} />
                  </div>
                  <div className="text-[10px] text-muted-foreground mt-1">
                    {pct >= 100 ? t("hours.full_week") : t("hours.of_40h", { pct: Math.round(pct) })}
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
