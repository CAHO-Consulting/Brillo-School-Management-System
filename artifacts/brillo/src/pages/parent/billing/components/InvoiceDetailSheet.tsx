import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { CalendarDays, Landmark, Copy, Check } from "lucide-react";
import { fmtCurrency, fmtDate } from "@/lib/fmt";
import { StatusBadge } from "@/components/StatusBadge";
import { BottomSheet } from "@/components/BottomSheet";
import { useI18n } from "@/lib/i18n";
import type { Invoice, InvoiceLineItem } from "@workspace/api-client-react";
import { lineTypeConfig } from "../helpers";

export function InvoiceDetailSheet({ invoice, onClose }: { invoice: Invoice | null; onClose: () => void }) {
  const { t } = useI18n();
  const [copied, setCopied] = useState(false);

  const { data: lineItems, isLoading } = useQuery({
    queryKey: ["/api/invoices", invoice?.id, "line-items"],
    queryFn: async () => {
      const res = await fetch(`/api/invoices/${invoice!.id}/line-items`);
      return res.json() as Promise<InvoiceLineItem[]>;
    },
    enabled: !!invoice,
  });

  const handleCopy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch { /* ignore */ }
  };

  return (
    <BottomSheet
      open={!!invoice}
      onOpenChange={(open) => { if (!open) onClose(); }}
      title={t("billing.invoice_detail")}
      description={invoice ? t("billing.invoice_issued", { date: fmtDate(invoice.issuedDate) }) : ""}
    >
      {!invoice ? null : (
        <div className="space-y-5 pt-1">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold text-foreground">{invoice.studentName}</p>
            <StatusBadge status={invoice.status} />
          </div>

          <div>
            <p className="text-xs font-bold text-primary uppercase tracking-wider mb-2">{t("billing.invoice_line_items")}</p>
            {isLoading ? (
              <div className="space-y-2">
                <div className="h-10 bg-muted rounded-xl animate-pulse" />
                <div className="h-10 bg-muted rounded-xl animate-pulse" />
              </div>
            ) : (
              <div className="bg-muted/50 rounded-2xl divide-y divide-card-border overflow-hidden">
                {lineItems?.map((item) => {
                  const { icon: Icon, colorClass, labelKey } = lineTypeConfig(item.lineType);
                  return (
                    <div key={item.id} className="flex items-center gap-3 px-4 py-3">
                      <div className="w-6 h-6 rounded-full bg-card flex items-center justify-center shrink-0 border border-card-border">
                        <Icon className={`w-3.5 h-3.5 ${colorClass}`} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-foreground truncate">{item.description}</p>
                        <p className="text-xs text-muted-foreground">{t(labelKey)}</p>
                      </div>
                      <p className="text-sm font-semibold text-foreground shrink-0">{fmtCurrency(item.amountCents)}</p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="flex items-center justify-between border-t border-card-border pt-4">
            <p className="text-sm font-bold text-foreground">{t("billing.invoice_total")}</p>
            <p className="text-xl font-bold text-foreground" style={{ fontFamily: "Fraunces, serif" }}>
              {fmtCurrency(invoice.totalCents)}
            </p>
          </div>

          <div className="flex items-center gap-3 bg-muted/50 rounded-2xl px-4 py-3">
            <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${invoice.status === "overdue" ? "bg-destructive/10" : "bg-primary/10"}`}>
              <CalendarDays className={`w-4 h-4 ${invoice.status === "overdue" ? "text-destructive" : "text-primary"}`} />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">{t("billing.invoice_due_on", { date: "" })}</p>
              <p className={`text-sm font-semibold ${invoice.status === "overdue" ? "text-destructive" : "text-foreground"}`}>
                {fmtDate(invoice.dueDate)}
              </p>
            </div>
          </div>

          {invoice.paymentReference && (
            <div>
              <p className="text-xs font-bold text-primary uppercase tracking-wider mb-2">{t("billing.invoice_payment_ref")}</p>
              <div className="flex items-center gap-3 bg-muted/50 rounded-2xl px-4 py-3">
                <div className="w-8 h-8 rounded-full bg-secondary/10 flex items-center justify-center shrink-0">
                  <Landmark className="w-4 h-4 text-secondary" />
                </div>
                <p className="flex-1 text-sm text-foreground">{invoice.paymentReference}</p>
                <button
                  onClick={() => handleCopy(invoice.paymentReference!)}
                  className="flex items-center gap-1 text-xs font-medium text-primary px-2 py-1 rounded-lg hover:bg-primary/10 transition-colors"
                >
                  {copied
                    ? <><Check className="w-3 h-3" />{t("billing.invoice_copied")}</>
                    : <><Copy className="w-3 h-3" />{t("billing.invoice_copy")}</>}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </BottomSheet>
  );
}
