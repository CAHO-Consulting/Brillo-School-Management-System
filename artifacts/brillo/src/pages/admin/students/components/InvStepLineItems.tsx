import { fmtCurrency } from "@/lib/fmt";
import { useI18n } from "@/lib/i18n";
import type { BillingPlan, FeePlan } from "@workspace/api-client-react";
import type { InvCustomLine } from "../types";
import { INV_INPUT_CLS } from "./inv-constants";
import { InvFeePlanToggleList } from "./InvFeePlanToggleList";
import { InvCustomLineEditor } from "./InvCustomLineEditor";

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

      <InvFeePlanToggleList feePlans={feePlans} addedFeeIds={addedFeeIds} onToggle={onToggleFee} />

      <InvCustomLineEditor
        customLines={customLines} onRemove={onRemoveCustom}
        customDesc={customDesc} setCustomDesc={setCustomDesc}
        customAmount={customAmount} setCustomAmount={setCustomAmount}
        onAdd={onAddCustom}
      />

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
