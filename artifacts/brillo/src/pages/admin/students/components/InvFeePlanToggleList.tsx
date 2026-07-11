import { fmtCurrency } from "@/lib/fmt";
import { useI18n } from "@/lib/i18n";
import { Check } from "lucide-react";
import type { FeePlan } from "@workspace/api-client-react";

export function InvFeePlanToggleList({ feePlans, addedFeeIds, onToggle }: {
  feePlans: FeePlan[];
  addedFeeIds: Set<number>;
  onToggle: (id: number) => void;
}) {
  const { t } = useI18n();

  if (feePlans.length === 0) return null;

  return (
    <section>
      <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">{t("billing.line_optional_fees")}</div>
      <div className="space-y-2">
        {feePlans.map((f: FeePlan) => {
          const on = addedFeeIds.has(f.id);
          return (
            <button key={f.id} type="button" onClick={() => onToggle(f.id)}
              className={`w-full text-left px-4 py-3 rounded-2xl border transition-colors flex items-center justify-between gap-3 ${on ? "bg-secondary/10 border-secondary" : "bg-card border-card-border hover:border-secondary/40"}`}>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium text-foreground">{f.name}</div>
                <div className="text-xs text-muted-foreground mt-0.5">
                  {f.feeType === "recurring" && f.recurrenceCycle ? `Recurring · ${f.recurrenceCycle}` : "One-time"}
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="text-sm font-semibold text-foreground" style={{ fontFamily: "Fraunces, serif" }}>{fmtCurrency(f.amountCents)}</span>
                <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-colors ${on ? "bg-secondary border-secondary" : "border-muted-foreground/40"}`}>
                  {on && <Check className="w-3 h-3 text-white" />}
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
