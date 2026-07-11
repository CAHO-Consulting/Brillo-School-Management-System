import { fmtCurrency } from "@/lib/fmt";
import { useI18n } from "@/lib/i18n";
import { Check, Trash2 } from "lucide-react";
import type { BillingPlan, FeePlan } from "@workspace/api-client-react";
import type { InvCustomLine } from "../types";
import { INV_INPUT_CLS } from "./inv-constants";

export function InvStepLineItems({
  tuitionPlan, feePlans, addedFeeIds, onToggleFee,
  customLines, onRemoveCustom,
  customDesc, setCustomDesc, customAmount, setCustomAmount, onAddCustom,
  dueDate, setDueDate, totalCents,
}: {
  tuitionPlan: BillingPlan | null;
  feePlans: FeePlan[];
  addedFeeIds: Set<number>;
  onToggleFee: (id: number) => void;
  customLines: InvCustomLine[];
  onRemoveCustom: (id: number) => void;
  customDesc: string;
  setCustomDesc: (v: string) => void;
  customAmount: string;
  setCustomAmount: (v: string) => void;
  onAddCustom: () => void;
  dueDate: string;
  setDueDate: (v: string) => void;
  totalCents: number;
}) {
  const { t } = useI18n();

  return (
    <div className="space-y-5">
      <section>
        <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">{t("billing.line_tuition")}</div>
        <div className="bg-primary/5 border border-primary/20 rounded-2xl px-4 py-3 flex items-center justify-between">
          <span className="text-sm font-medium text-foreground">{tuitionPlan?.name} Tuition</span>
          <span className="text-sm font-bold text-foreground" style={{ fontFamily: "Fraunces, serif" }}>{fmtCurrency(tuitionPlan?.rateCents ?? 0)}</span>
        </div>
      </section>

      {feePlans.length > 0 && (
        <section>
          <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">{t("billing.line_optional_fees")}</div>
          <div className="space-y-2">
            {feePlans.map((f: FeePlan) => {
              const on = addedFeeIds.has(f.id);
              return (
                <button key={f.id} type="button" onClick={() => onToggleFee(f.id)}
                  className={`w-full text-left px-4 py-3 rounded-2xl border transition-colors flex items-center justify-between gap-3 ${on ? "bg-secondary/10 border-secondary" : "bg-card border-card-border hover:border-secondary/40"}`}>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium text-foreground">{f.name}</div>
                    <div className="text-xs text-muted-foreground mt-0.5">{f.feeType === "recurring" && f.recurrenceCycle ? `Recurring · ${f.recurrenceCycle}` : "One-time"}</div>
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
      )}

      <section>
        <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">{t("billing.line_custom_charge")}</div>
        {customLines.length > 0 && (
          <div className="space-y-2 mb-2">
            {customLines.map((l) => (
              <div key={l.id} className="flex items-center justify-between px-4 py-3 bg-card border border-card-border rounded-2xl">
                <span className="text-sm text-foreground">{l.description}</span>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-sm font-semibold text-foreground" style={{ fontFamily: "Fraunces, serif" }}>{fmtCurrency(l.amountCents)}</span>
                  <button onClick={() => onRemoveCustom(l.id)} className="text-muted-foreground hover:text-destructive transition-colors"><Trash2 className="w-3.5 h-3.5" /></button>
                </div>
              </div>
            ))}
          </div>
        )}
        <div className="flex gap-2">
          <input value={customDesc} onChange={(e) => setCustomDesc(e.target.value)} placeholder={t("billing.custom_desc_placeholder")} className={`${INV_INPUT_CLS} flex-1`}
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); onAddCustom(); } }} />
          <div className="relative w-24 shrink-0">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">$</span>
            <input type="number" min="0" step="0.01" value={customAmount} onChange={(e) => setCustomAmount(e.target.value)} placeholder="0.00" className={`${INV_INPUT_CLS} pl-6 pr-2`}
              onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); onAddCustom(); } }} />
          </div>
          <button type="button" onClick={onAddCustom} className="shrink-0 px-3 py-2 rounded-xl bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 transition-colors">
            {t("billing.custom_add_btn")}
          </button>
        </div>
      </section>

      <section>
        <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">{t("billing.due_date")}</div>
        <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className={INV_INPUT_CLS} />
      </section>

      <div className="bg-muted rounded-2xl px-4 py-3 flex items-center justify-between">
        <span className="text-sm font-semibold text-foreground">{t("billing.invoice_total")}</span>
        <span className="text-xl font-bold text-primary" style={{ fontFamily: "Fraunces, serif" }}>{fmtCurrency(totalCents)}</span>
      </div>
    </div>
  );
}
