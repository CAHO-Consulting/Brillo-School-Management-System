import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { fmtCurrency } from "@/lib/fmt";
import { useI18n } from "@/lib/i18n";
import { Plus, Pencil } from "lucide-react";
import { BillingPlanCycle } from "@workspace/api-client-react";
import type { BillingPlan } from "@workspace/api-client-react";
import { CYCLE_COLORS } from "../constants";
import { BillingPlanSheet } from "./BillingPlanSheet";

function PlanCard({ plan, onEdit }: { plan: BillingPlan; onEdit: () => void }) {
  const { t } = useI18n();
  const colorCls = CYCLE_COLORS[plan.cycle] ?? "bg-muted text-muted-foreground border-border";

  function cycleLabel(cycle: BillingPlanCycle) {
    return t(`billing.cycle.${cycle}` as any) ?? cycle;
  }

  return (
    <div className="bg-card border border-card-border rounded-2xl p-4 shadow-xs">
      <div className="flex items-center justify-between gap-3">
        <div className="flex-1 min-w-0">
          <div className="text-sm font-semibold text-foreground">{plan.name}</div>
          <div className="text-xl font-bold text-foreground mt-1" style={{ fontFamily: "Fraunces, serif" }}>
            {fmtCurrency(plan.rateCents)}
            <span className="text-sm font-normal text-muted-foreground ml-1">
              {t("billing.per_cycle", { cycle: cycleLabel(plan.cycle) })}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className={`text-xs font-semibold px-2.5 py-1 rounded-full border ${colorCls}`}>
            {cycleLabel(plan.cycle)}
          </span>
          <button
            onClick={onEdit}
            title={t("billing.edit_plan")}
            className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-accent text-muted-foreground transition-colors"
          >
            <Pencil className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}

export function PlansTab() {
  const { t } = useI18n();
  const [showForm, setShowForm] = useState(false);
  const [editingPlan, setEditingPlan] = useState<BillingPlan | null>(null);

  const sheetKey = editingPlan ? `edit-${editingPlan.id}` : showForm ? "new" : null;
  const sheetOpen = !!(editingPlan || showForm);

  const { data: plans, isLoading } = useQuery({
    queryKey: ["/api/billing-plans"],
    queryFn: async () => {
      const res = await fetch("/api/billing-plans");
      return res.json() as Promise<BillingPlan[]>;
    },
  });

  return (
    <div className="flex-1 overflow-y-auto relative">
      <div className="px-4 md:px-6 pb-24 max-w-3xl">
        {isLoading ? (
          <div className="space-y-3">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="bg-card border border-card-border rounded-2xl h-20 animate-pulse" />
            ))}
          </div>
        ) : plans && plans.length > 0 ? (
          <div className="space-y-3">
            {plans.map((plan) => (
              <PlanCard key={plan.id} plan={plan} onEdit={() => setEditingPlan(plan)} />
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center mb-3">
              <span className="text-2xl">💳</span>
            </div>
            <p className="text-sm text-muted-foreground">{t("billing.plans_empty")}</p>
          </div>
        )}
      </div>

      <button
        onClick={() => setShowForm(true)}
        aria-label={t("billing.add_plan")}
        className="fixed bottom-6 right-6 z-20 w-14 h-14 rounded-full bg-primary text-primary-foreground shadow-xl hover:bg-primary/90 active:scale-95 transition-all flex items-center justify-center"
      >
        <Plus className="w-6 h-6" />
      </button>

      {sheetOpen && (
        <BillingPlanSheet
          key={sheetKey!}
          plan={editingPlan ?? undefined}
          onClose={() => { setShowForm(false); setEditingPlan(null); }}
        />
      )}
    </div>
  );
}
