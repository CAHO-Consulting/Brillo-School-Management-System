import { fmtCurrency } from "@/lib/fmt";
import { useI18n } from "@/lib/i18n";
import { Check } from "lucide-react";
import type { BillingPlan } from "@workspace/api-client-react";
import { INV_CYCLE_COLORS, type InvCycle } from "./inv-constants";

export function InvStepPlan({ plans, selected, onSelect }: {
  plans: BillingPlan[];
  selected: BillingPlan | null;
  onSelect: (p: BillingPlan) => void;
}) {
  const { t } = useI18n();

  return (
    <div className="space-y-2">
      {plans.map((p: BillingPlan) => {
        const cycle = p.cycle as InvCycle;
        const colorCls = INV_CYCLE_COLORS[cycle] ?? "bg-muted text-muted-foreground border-border";
        const isSelected = selected?.id === p.id;
        return (
          <button
            key={p.id}
            onClick={() => onSelect(p)}
            className={`w-full text-left px-4 py-3 rounded-2xl border transition-colors ${isSelected ? "bg-primary/10 border-primary" : "bg-card border-card-border hover:border-primary/40"}`}
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex-1 min-w-0">
                <div className="text-sm font-semibold text-foreground">{p.name}</div>
                <div className="text-base font-bold text-foreground mt-0.5" style={{ fontFamily: "Fraunces, serif" }}>
                  {fmtCurrency(p.rateCents)}
                  <span className="text-xs font-normal text-muted-foreground ml-1">
                    {t("billing.per_cycle", { cycle: t(`billing.cycle.${p.cycle}`) ?? p.cycle })}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className={`text-xs font-semibold px-2.5 py-1 rounded-full border ${colorCls}`}>
                  {t(`billing.cycle.${cycle}`) ?? cycle}
                </span>
                {isSelected && <Check className="w-4 h-4 text-primary" />}
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
}
