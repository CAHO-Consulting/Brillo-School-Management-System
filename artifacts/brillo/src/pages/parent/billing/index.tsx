import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { fmtCurrency } from "@/lib/fmt";
import { EmptyState } from "@/components/EmptyState";
import { useI18n } from "@/lib/i18n";
import type { Invoice } from "@workspace/api-client-react";
import { PARENT_ID, type PlanSummary } from "./constants";
import { PlanSummaryCard } from "./components/PlanSummaryCard";
import { InvoiceCard } from "./components/InvoiceCard";
import { InvoiceDetailSheet } from "./components/InvoiceDetailSheet";

export default function ParentBilling() {
  const { t } = useI18n();
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);

  const { data: invoices, isLoading: invoicesLoading } = useQuery({
    queryKey: ["/api/invoices", "parent", PARENT_ID],
    queryFn: async () => {
      const res = await fetch(`/api/invoices?parentId=${PARENT_ID}`);
      return res.json() as Promise<Invoice[]>;
    },
  });

  const { data: planSummaries, isLoading: plansLoading } = useQuery({
    queryKey: ["/api/parents", PARENT_ID, "billing-summary"],
    queryFn: async () => {
      const res = await fetch(`/api/parents/${PARENT_ID}/billing-summary`);
      return res.json() as Promise<PlanSummary[]>;
    },
  });

  const unpaidTotal = invoices
    ?.filter((i) => i.status === "due" || i.status === "overdue")
    .reduce((sum, i) => sum + i.totalCents, 0) ?? 0;

  const overdueCount = invoices?.filter((i) => i.status === "overdue").length ?? 0;

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="px-4 md:px-6 py-4 md:py-6 max-w-4xl space-y-4">

        <PlanSummaryCard summaries={planSummaries ?? []} isLoading={plansLoading} />

        {unpaidTotal > 0 && (
          <div className="bg-primary rounded-2xl p-4 text-primary-foreground">
            <div className="text-xs font-medium opacity-80 mb-1">{t("billing.amount_due")}</div>
            <div className="text-3xl font-semibold" style={{ fontFamily: "Fraunces, serif" }}>
              {fmtCurrency(unpaidTotal)}
            </div>
            {overdueCount > 0 && (
              <p className="text-xs opacity-80 mt-1">
                {t("billing.overdue_invoices", { count: overdueCount })}
              </p>
            )}
          </div>
        )}

        <h2 className="text-xs font-bold text-primary uppercase tracking-wider">{t("billing.invoices")}</h2>

        {invoicesLoading ? (
          <div className="space-y-3">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="bg-card border border-card-border rounded-2xl p-4 animate-pulse h-20" />
            ))}
          </div>
        ) : invoices && invoices.length > 0 ? (
          <div className="space-y-3">
            {invoices.map((inv) => (
              <InvoiceCard key={inv.id} invoice={inv} onOpen={() => setSelectedInvoice(inv)} />
            ))}
          </div>
        ) : (
          <EmptyState type="invoices" message={t("billing.no_invoices")} />
        )}

      </div>

      <InvoiceDetailSheet invoice={selectedInvoice} onClose={() => setSelectedInvoice(null)} />
    </div>
  );
}
