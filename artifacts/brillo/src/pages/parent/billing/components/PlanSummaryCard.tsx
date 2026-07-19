import { CreditCard, CalendarDays, AlertCircle } from "lucide-react";
import { fmtCurrency, fmtDate } from "@/lib/fmt";
import { useI18n } from "@/lib/i18n";
import type { PlanSummary } from "../constants";
import { cycleLabel } from "../helpers";

export function PlanSummaryCard({ summaries, isLoading }: { summaries: PlanSummary[]; isLoading: boolean }) {
  const { t } = useI18n();

  if (isLoading) {
    return <div className="bg-card border border-card-border rounded-2xl p-4 animate-pulse h-24" />;
  }

  return (
    <div className="bg-card border border-card-border rounded-2xl overflow-hidden shadow-xs">
      <div className="flex items-center gap-2 px-4 pt-4 pb-3 border-b border-card-border">
        <CreditCard className="w-4 h-4 text-primary" />
        <span className="text-xs font-bold text-primary uppercase tracking-wider">{t("billing.plan_summary")}</span>
      </div>
      {summaries.length === 0 ? (
        <p className="px-4 py-4 text-sm text-muted-foreground">{t("billing.plan_none")}</p>
      ) : (
        <div className="divide-y divide-card-border">
          {summaries.map((s) => (
            <div key={s.studentId} className="px-4 py-3 flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-foreground truncate">{s.studentName}</p>
                <p className="text-xs text-muted-foreground mt-0.5">{s.plan ? s.plan.name : t("billing.plan_none")}</p>
              </div>
              <div className="text-right shrink-0">
                {s.plan && (
                  <p className="text-base font-semibold text-foreground" style={{ fontFamily: "Fraunces, serif" }}>
                    {fmtCurrency(s.plan.rateCents)}
                    <span className="text-xs font-normal text-muted-foreground">{cycleLabel(s.plan.cycle, t)}</span>
                  </p>
                )}
                {s.nextDueDate && (
                  <div className="flex items-center justify-end gap-1 mt-1">
                    {s.nextDueStatus === "overdue"
                      ? <AlertCircle className="w-3 h-3 text-destructive" />
                      : <CalendarDays className="w-3 h-3 text-muted-foreground" />}
                    <span className={`text-xs ${s.nextDueStatus === "overdue" ? "text-destructive font-medium" : "text-muted-foreground"}`}>
                      {s.nextDueStatus === "overdue" ? t("billing.plan_overdue_badge") : t("billing.plan_next_due")}{" "}
                      {fmtDate(s.nextDueDate)}
                    </span>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
