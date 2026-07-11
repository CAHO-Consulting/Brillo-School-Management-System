import { fmtCurrency, fmtDate } from "@/lib/fmt";
import { useI18n } from "@/lib/i18n";
import type { BillingPlan, FeePlan } from "@workspace/api-client-react";
import type { InvCustomLine } from "../types";

export function InvStepReview({ tuitionPlan, selectedFees, customLines, dueDate, totalCents }: {
  tuitionPlan: BillingPlan | null;
  selectedFees: FeePlan[];
  customLines: InvCustomLine[];
  dueDate: string;
  totalCents: number;
}) {
  const { t } = useI18n();

  const allLines = [
    { description: `${tuitionPlan?.name} Tuition`, amountCents: tuitionPlan?.rateCents ?? 0 },
    ...selectedFees.map((f: FeePlan) => ({ description: f.name, amountCents: f.amountCents })),
    ...customLines.map((l) => ({ description: l.description, amountCents: l.amountCents })),
  ];

  return (
    <div className="space-y-4">
      <div>
        <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">{t("billing.due_date")}</div>
        <div className="text-sm font-semibold text-foreground">{fmtDate(dueDate)}</div>
      </div>
      <div>
        <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">{t("billing.step_line_items")}</div>
        <div className="bg-card border border-card-border rounded-2xl overflow-hidden">
          {allLines.map((line, i) => (
            <div key={i} className={`flex items-center justify-between px-4 py-3 ${i < allLines.length - 1 ? "border-b border-border" : ""}`}>
              <span className="text-sm text-foreground">{line.description}</span>
              <span className="text-sm font-semibold text-foreground" style={{ fontFamily: "Fraunces, serif" }}>{fmtCurrency(line.amountCents)}</span>
            </div>
          ))}
          <div className="flex items-center justify-between px-4 py-3 bg-primary/5 border-t border-primary/15">
            <span className="text-sm font-bold text-foreground">{t("billing.invoice_total")}</span>
            <span className="text-lg font-bold text-primary" style={{ fontFamily: "Fraunces, serif" }}>{fmtCurrency(totalCents)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
