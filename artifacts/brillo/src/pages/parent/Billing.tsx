import { useQuery } from "@tanstack/react-query";
import { fmtCurrency, fmtDate } from "@/lib/fmt";
import { StatusBadge } from "@/components/StatusBadge";
import { CreditCard, ChevronRight } from "lucide-react";

const PARENT_ID = 1;

export default function ParentBilling() {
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

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="px-4 py-4">

        {unpaidTotal > 0 && (
          <div className="bg-primary rounded-2xl p-4 mb-4 text-primary-foreground">
            <div className="text-xs font-medium opacity-80 mb-1">Amount Due</div>
            <div className="text-3xl font-semibold" style={{ fontFamily: "Fraunces, serif" }}>
              {fmtCurrency(unpaidTotal)}
            </div>
            <p className="text-xs opacity-80 mt-1">
              {invoices?.filter((i: any) => i.status === "overdue").length ?? 0} overdue invoice(s)
            </p>
          </div>
        )}

        <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">Invoices</h2>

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
          <div className="text-center py-12 text-muted-foreground text-sm">
            <CreditCard className="w-8 h-8 mx-auto mb-2 opacity-30" />
            No invoices found
          </div>
        )}
      </div>
    </div>
  );
}

function InvoiceCard({ invoice }: { invoice: any }) {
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
            Due {fmtDate(invoice.dueDate)}
          </div>
          {invoice.paymentReference && (
            <div className="text-xs text-muted-foreground mt-2 bg-muted px-2 py-1 rounded-lg">
              Pay via: {invoice.paymentReference}
            </div>
          )}
        </div>
        <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0 mt-1" />
      </div>
    </div>
  );
}
