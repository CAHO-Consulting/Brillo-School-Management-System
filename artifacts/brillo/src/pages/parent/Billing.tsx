import { useQuery } from "@tanstack/react-query";
import { fmtCurrency, fmtDate } from "@/lib/fmt";
import { StatusBadge } from "@/components/StatusBadge";
import { ChevronRight } from "lucide-react";
import { EmptyState } from "@/components/EmptyState";
import { useI18n } from "@/lib/i18n";

const PARENT_ID = 1;

export default function ParentBilling() {
  const { t } = useI18n();

  const { data: invoices, isLoading } = useQuery({
    queryKey: ["/api/invoices", "parent", PARENT_ID],
    queryFn: async () => {
      const res = await fetch(`/api/invoices?parentId=${PARENT_ID}`);
      return res.json() as Promise<any[]>;
    },
  });

  const unpaidTotal = invoices
    ?.filter((i: any) => i.status === "due" || i.status === "overdue")
    .reduce((sum: number, i: any) => sum + i.totalCents, 0) ?? 0;

  const overdueCount = invoices?.filter((i: any) => i.status === "overdue").length ?? 0;

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="px-4 md:px-6 py-4 md:py-6 max-w-4xl">

        {unpaidTotal > 0 && (
          <div className="bg-primary rounded-2xl p-4 mb-4 text-primary-foreground">
            <div className="text-xs font-medium opacity-80 mb-1">{t("billing.amount_due")}</div>
            <div className="text-3xl font-semibold" style={{ fontFamily: "Fraunces, serif" }}>
              {fmtCurrency(unpaidTotal)}
            </div>
            <p className="text-xs opacity-80 mt-1">
              {t("billing.overdue_invoices", { count: overdueCount })}
            </p>
          </div>
        )}

        <h2 className="text-xs font-bold text-primary uppercase tracking-wider mb-3">{t("billing.invoices")}</h2>

        {isLoading ? (
          <div className="space-y-3">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="bg-card border border-card-border rounded-2xl p-4 animate-pulse h-20" />
            ))}
          </div>
        ) : invoices && invoices.length > 0 ? (
          <div className="space-y-3">
            {invoices.map((inv: any) => (
              <InvoiceCard key={inv.id} invoice={inv} />
            ))}
          </div>
        ) : (
          <EmptyState type="invoices" message={t("billing.no_invoices")} />
        )}
      </div>
    </div>
  );
}

function InvoiceCard({ invoice }: { invoice: any }) {
  const { t } = useI18n();
  return (
    <div className="bg-card border border-card-border rounded-2xl p-4 shadow-xs">
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <StatusBadge status={invoice.status} />
          </div>
          <div className="text-base font-semibold text-foreground">{fmtCurrency(invoice.totalCents)}</div>
          <div className="text-xs text-muted-foreground mt-1">
            {invoice.studentName && <span>{invoice.studentName} · </span>}
            {t("common.due_date", { date: fmtDate(invoice.dueDate) })}
          </div>
          {invoice.paymentReference && (
            <div className="text-xs text-muted-foreground mt-2 bg-muted px-2 py-1 rounded-lg">
              {t("common.pay_via", { ref: invoice.paymentReference })}
            </div>
          )}
        </div>
        <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0 mt-1" />
      </div>
    </div>
  );
}
