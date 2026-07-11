import { useQuery } from "@tanstack/react-query";
import { fmtDate } from "@/lib/fmt";
import { useI18n } from "@/lib/i18n";
import type { HoursSummary, HoursSummaryDailyBreakdownItem, HoursSummaryPreviousWeeksItem } from "@workspace/api-client-react";

const DAY_LABELS = ["M", "T", "W", "T", "F", "S", "S"];

export function WeeklyHoursCard({ staffId }: { staffId: number }) {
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
  const todayStr = new Date().toISOString().slice(0, 10);

  return (
    <section>
      <h3 className="text-xs font-bold text-primary uppercase tracking-wider mb-2">
        {t("staff.weekly_hours")}
      </h3>
      <div className="bg-card border border-card-border rounded-2xl p-4 space-y-4">
        <div>
          <div className="text-xs text-muted-foreground mb-1">{t("staff.current_week")}</div>
          <div className="flex items-baseline gap-1">
            <span className="text-3xl font-bold text-foreground">{h}</span>
            <span className="text-base text-muted-foreground">h</span>
            <span className="text-3xl font-bold text-foreground ml-1">{m}</span>
            <span className="text-base text-muted-foreground">m</span>
          </div>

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
