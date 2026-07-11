import { useState, useEffect } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { fmtCurrency } from "@/lib/fmt";
import { toast } from "@/hooks/use-toast";
import { useI18n } from "@/lib/i18n";
import { X, Check } from "lucide-react";
import { BillingPlanCycle } from "@workspace/api-client-react";
import { CYCLES, FEE_TYPE_COLORS } from "../constants";
import { Field, INPUT_CLS } from "./shared";

export function NewFeeSheet({ onClose }: { onClose: () => void }) {
  const { t } = useI18n();
  const qc = useQueryClient();

  const [name, setName] = useState("");
  const [amountDollars, setAmountDollars] = useState("");
  const [feeType, setFeeType] = useState<"one_time" | "recurring">("one_time");
  const [recurrenceCycle, setRecurrenceCycle] = useState<BillingPlanCycle>("monthly");
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose]);

  const mutation = useMutation({
    mutationFn: async (body: object) => {
      const res = await fetch("/api/fee-plans", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["/api/fee-plans"] });
      toast({ title: t("billing.toast_fee_added") });
      onClose();
    },
    onError: () => toast({ title: t("billing.toast_fee_failed"), variant: "destructive" }),
  });

  function validate() {
    const errs: Record<string, string> = {};
    if (!name.trim()) errs.name = t("billing.err_fee_name");
    const dollars = parseFloat(amountDollars);
    if (!amountDollars || isNaN(dollars) || dollars <= 0) errs.amount = t("billing.err_amount");
    setErrors(errs);
    return Object.keys(errs).length === 0;
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!validate()) return;
    mutation.mutate({
      name: name.trim(),
      amountCents: Math.round(parseFloat(amountDollars) * 100),
      feeType,
      recurrenceCycle: feeType === "recurring" ? recurrenceCycle : null,
    });
  }

  return (
    <div className="fixed inset-0 z-30 flex flex-col justify-end">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />

      <div className="relative bg-background rounded-t-3xl shadow-2xl max-h-[90dvh] flex flex-col overflow-hidden">
        <div className="px-5 pt-4 pb-3 border-b border-border shrink-0">
          <div className="w-10 h-1 bg-border rounded-full mx-auto mb-4" />
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-foreground" style={{ fontFamily: "Fraunces, serif" }}>
              {t("billing.new_fee")}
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
          <Field label={t("billing.fee_name")} error={errors.name}>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Late Pickup Fee"
              className={INPUT_CLS}
            />
          </Field>

          <Field label={t("billing.amount_dollars")} error={errors.amount}>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm font-medium">$</span>
              <input
                type="number"
                min="0"
                step="0.01"
                value={amountDollars}
                onChange={(e) => setAmountDollars(e.target.value)}
                placeholder="25.00"
                className={`${INPUT_CLS} pl-7`}
              />
            </div>
          </Field>

          <Field label={t("billing.fee_type")}>
            <div className="flex gap-2">
              {(["one_time", "recurring"] as const).map((ft) => (
                <button
                  key={ft}
                  type="button"
                  onClick={() => setFeeType(ft)}
                  className={`flex-1 py-2.5 px-3 rounded-xl border text-sm font-medium transition-colors flex items-center justify-center gap-1.5 ${
                    feeType === ft
                      ? "bg-primary/10 border-primary text-primary"
                      : "border-border text-muted-foreground hover:border-primary/40 hover:text-foreground"
                  }`}
                >
                  {feeType === ft && <Check className="w-3.5 h-3.5 shrink-0" />}
                  {t(`billing.fee_type.${ft}` as any)}
                </button>
              ))}
            </div>
          </Field>

          {feeType === "recurring" && (
            <Field label={t("billing.recurrence_cycle")} error={errors.recurrence}>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {CYCLES.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setRecurrenceCycle(c)}
                    className={`py-2.5 px-3 rounded-xl border text-sm font-medium transition-colors text-left ${
                      recurrenceCycle === c
                        ? "bg-primary/10 border-primary text-primary"
                        : "border-border text-muted-foreground hover:border-primary/40 hover:text-foreground"
                    }`}
                  >
                    <div className="flex items-center gap-1.5">
                      {recurrenceCycle === c && <Check className="w-3.5 h-3.5 shrink-0" />}
                      {t(`billing.cycle.${c}` as any)}
                    </div>
                  </button>
                ))}
              </div>
            </Field>
          )}

          {name.trim() && amountDollars && parseFloat(amountDollars) > 0 && (
            <div className="bg-primary/5 border border-primary/15 rounded-2xl p-4">
              <div className="text-xs text-muted-foreground mb-1">Preview</div>
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-sm font-semibold text-foreground">{name.trim()}</div>
                  <div className="flex items-baseline gap-1.5 mt-0.5">
                    <span className="text-lg font-bold text-foreground" style={{ fontFamily: "Fraunces, serif" }}>
                      {fmtCurrency(Math.round(parseFloat(amountDollars) * 100))}
                    </span>
                    {feeType === "recurring" && (
                      <span className="text-xs text-muted-foreground">
                        / {t(`billing.cycle.${recurrenceCycle}` as any)}
                      </span>
                    )}
                  </div>
                </div>
                <span className={`text-xs font-semibold px-2.5 py-1 rounded-full border ${FEE_TYPE_COLORS[feeType]}`}>
                  {t(`billing.fee_type.${feeType}` as any)}
                </span>
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={mutation.isPending}
            className="w-full py-3 rounded-2xl bg-primary text-primary-foreground font-semibold text-sm hover:bg-primary/90 disabled:opacity-60 transition-colors"
          >
            {mutation.isPending ? t("common.loading") : t("billing.add_fee")}
          </button>

          <div className="pb-safe h-4" />
        </form>
      </div>
    </div>
  );
}
