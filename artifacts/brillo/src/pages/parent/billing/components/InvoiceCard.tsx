import { ChevronRight } from "lucide-react";
import { fmtCurrency, fmtDate } from "@/lib/fmt";
import { StatusBadge } from "@/components/StatusBadge";
import { useI18n } from "@/lib/i18n";
import type { Invoice } from "@workspace/api-client-react";

export function InvoiceCard({ invoice, onOpen }: { invoice: Invoice; onOpen: () => void }) {
  const { t } = useI18n();
  return (
    <button
      onClick={onOpen}
      className="w-full text-left bg-card border border-card-border rounded-2xl p-4 shadow-xs active:scale-[0.99] transition-transform"
    >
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
    </button>
  );
}
