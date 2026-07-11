import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { fmtCurrency } from "@/lib/fmt";
import { useI18n } from "@/lib/i18n";
import { toast } from "@/hooks/use-toast";
import { Check, X } from "lucide-react";
import type { BillingPlan } from "@workspace/api-client-react";
import { INV_CYCLE_COLORS, type InvCycle } from "./inv-constants";

export function ChangePlanSheet({ studentId, onClose, onAssigned }: {
  studentId: number;
  onClose: () => void;
  onAssigned: () => void;
}) {
  const { t } = useI18n();
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);

  const { data: plans, isLoading } = useQuery({
    queryKey: ["/api/billing-plans"],
    queryFn: async () => (await fetch("/api/billing-plans")).json() as Promise<BillingPlan[]>,
  });

  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [onClose]);

  async function handleAssign() {
    if (!selectedId) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/students/${studentId}/billing-plan`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ billingPlanId: selectedId }),
      });
      if (!res.ok) throw new Error("Failed");
      toast({ title: t("billing.toast_plan_assigned") });
      onAssigned();
    } catch {
      toast({ title: t("billing.toast_plan_assign_failed"), variant: "destructive" });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-30 flex flex-col justify-end">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-background rounded-t-3xl shadow-2xl max-h-[80dvh] flex flex-col overflow-hidden">
        <div className="px-5 pt-4 pb-3 border-b border-border shrink-0">
          <div className="w-10 h-1 bg-border rounded-full mx-auto mb-4" />
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-foreground" style={{ fontFamily: "Fraunces, serif" }}>
              {t("billing.change_plan_title")}
            </h2>
            <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-accent transition-colors text-muted-foreground">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
        <div className="overflow-y-auto flex-1 px-5 py-4">
          {isLoading ? (
            <div className="space-y-2">
              {[...Array(4)].map((_, i) => <div key={i} className="bg-card border border-card-border rounded-2xl h-16 animate-pulse" />)}
            </div>
          ) : (
            <div className="space-y-2">
              {(plans ?? []).map((plan: BillingPlan) => {
                const cycle = plan.cycle as InvCycle;
                const colorCls = INV_CYCLE_COLORS[cycle] ?? "bg-muted text-muted-foreground border-border";
                const isSelected = selectedId === plan.id;
                return (
                  <button
                    key={plan.id}
                    onClick={() => setSelectedId(plan.id)}
                    className={["w-full text-left rounded-2xl p-4 border transition-colors", isSelected ? "bg-primary/10 border-primary" : "bg-card border-card-border hover:bg-accent"].join(" ")}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-semibold text-foreground">{plan.name}</div>
                        <div className="text-xs text-muted-foreground mt-0.5">
                          {fmtCurrency(plan.rateCents)}
                          <span className="ml-1">{t(`billing.cycle.${cycle}`)}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className={`text-xs font-semibold px-2 py-0.5 rounded-full border ${colorCls}`}>{t(`billing.cycle.${cycle}`)}</span>
                        {isSelected && <Check className="w-4 h-4 text-primary" />}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
          <button
            onClick={handleAssign}
            disabled={!selectedId || saving}
            className="mt-4 w-full py-3 rounded-2xl bg-primary text-primary-foreground font-semibold text-sm hover:bg-primary/90 disabled:opacity-50 transition-colors"
          >
            {saving ? t("common.loading") : t("billing.assign_plan")}
          </button>
          <div className="pb-safe h-4" />
        </div>
      </div>
    </div>
  );
}
