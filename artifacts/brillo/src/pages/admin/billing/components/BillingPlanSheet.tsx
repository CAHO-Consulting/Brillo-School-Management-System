import { useState, useEffect } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { fmtCurrency } from "@/lib/fmt";
import { toast } from "@/hooks/use-toast";
import { useI18n } from "@/lib/i18n";
import { X, Check } from "lucide-react";
import { BillingPlanCycle } from "@workspace/api-client-react";
import type { BillingPlan } from "@workspace/api-client-react";
import { CYCLES } from "../constants";
import { Field, INPUT_CLS } from "./shared";

export function BillingPlanSheet({ plan, onClose }: { plan?: BillingPlan; onClose: () => void }) {
  const { t } = useI18n();
  const qc = useQueryClient();
  const isEdit = !!plan;

  const [name, setName] = useState(plan?.name ?? "");
  const [rateDollars, setRateDollars] = useState(plan ? String(plan.rateCents / 100) : "");
  const [cycle, setCycle] = useState<BillingPlanCycle>(plan?.cycle ?? "monthly");
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose]);

  const mutation = useMutation({
    mutationFn: async (body: { name: string; rateCents: number; cycle: string }) => {
      const url    = isEdit ? `/api/billing-plans/${plan.id}` : "/api/billing-plans";
      const method = isEdit ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["/api/billing-plans"] });
      toast({ title: isEdit ? t("billing.toast_plan_updated") : t("billing.toast_plan_added") });
      onClose();
    },
    onError: () => toast({
      title: isEdit ? t("billing.toast_plan_update_failed") : t("billing.toast_plan_failed"),
      variant: "destructive",
    }),
  });

  function validate() {
    const errs: Record<string, string> = {};
    if (!name.trim()) errs.name = t("billing.err_plan_name");
    const dollars = parseFloat(rateDollars);
    if (!rateDollars || isNaN(dollars) || dollars <= 0) errs.rate = t("billing.err_rate");
    setErrors(errs);
    return Object.keys(errs).length === 0;
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!validate()) return;
    mutation.mutate({
      name: name.trim(),
      rateCents: Math.round(parseFloat(rateDollars) * 100),
      cycle,
    });
  }

  return (
    <div className="fixed inset-0 z-30 flex flex-col justify-end">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />

      <div className="relative bg-background rounded-t-3xl shadow-2xl max-h-[85dvh] flex flex-col overflow-hidden">
        <div className="px-5 pt-4 pb-3 border-b border-border shrink-0">
          <div className="w-10 h-1 bg-border rounded-full mx-auto mb-4" />
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-foreground" style={{ fontFamily: "Fraunces, serif" }}>
              {isEdit ? t("billing.edit_plan") : t("billing.new_plan")}
            </h2>
            <button
              onClick={onClose}
              className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-accent transition-colors text-muted-foreground"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto flex-1 px-5 py-4 space-y-4">
          <Field label={t("billing.plan_name")} error={errors.name}>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Full-Time Monthly"
              autoComplete="off"
              className={INPUT_CLS}
            />
          </Field>

          <Field label={t("billing.rate_dollars")} error={errors.rate}>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm font-medium">$</span>
              <input
                type="number"
                min="0"
                step="0.01"
                value={rateDollars}
                onChange={(e) => setRateDollars(e.target.value)}
                placeholder="1800.00"
                autoComplete="off"
                className={`${INPUT_CLS} pl-7`}
              />
            </div>
          </Field>

          <Field label={t("billing.cycle")} error={errors.cycle}>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {CYCLES.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCycle(c)}
                  className={`py-2.5 px-3 rounded-xl border text-sm font-medium transition-colors text-left ${
                    cycle === c
                      ? "bg-primary/10 border-primary text-primary"
                      : "border-border text-muted-foreground hover:border-primary/40 hover:text-foreground"
                  }`}
                >
                  <div className="flex items-center gap-1.5">
                    {cycle === c && <Check className="w-3.5 h-3.5 shrink-0" />}
                    {t(`billing.cycle.${c}` as any)}
                  </div>
                </button>
              ))}
            </div>
          </Field>

          {name.trim() && rateDollars && parseFloat(rateDollars) > 0 && (
            <div className="bg-primary/5 border border-primary/15 rounded-2xl p-4">
              <div className="text-xs text-muted-foreground mb-1">Preview</div>
              <div className="text-sm font-semibold text-foreground">{name.trim()}</div>
              <div className="text-lg font-bold text-foreground mt-0.5" style={{ fontFamily: "Fraunces, serif" }}>
                {fmtCurrency(Math.round(parseFloat(rateDollars) * 100))}
                <span className="text-xs font-normal text-muted-foreground ml-1">
                  / {t(`billing.cycle.${cycle}` as any)}
                </span>
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={mutation.isPending}
            className="w-full py-3 rounded-2xl bg-primary text-primary-foreground font-semibold text-sm hover:bg-primary/90 disabled:opacity-60 transition-colors"
          >
            {mutation.isPending
              ? t("common.loading")
              : isEdit ? t("billing.save_changes") : t("billing.add_plan")}
          </button>

          <div className="pb-safe h-4" />
        </form>
      </div>
    </div>
  );
}
