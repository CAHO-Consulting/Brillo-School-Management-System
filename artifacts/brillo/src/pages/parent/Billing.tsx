import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { fmtCurrency, fmtDate } from "@/lib/fmt";
import { StatusBadge } from "@/components/StatusBadge";
import { BottomSheet } from "@/components/BottomSheet";
import { ChevronRight, CreditCard, CalendarDays, AlertCircle, Receipt, Landmark, BookOpen, Tag, Copy, Check } from "lucide-react";
import { EmptyState } from "@/components/EmptyState";
import { useI18n } from "@/lib/i18n";

const PARENT_ID = 1;

type Invoice = {
  id: number;
  studentId: number;
  studentName: string;
  billingPlanId: number | null;
  issuedDate: string;
  dueDate: string;
  status: string;
  totalCents: number;
  paymentReference: string | null;
};

type LineItem = {
  id: number;
  invoiceId: number;
  description: string;
  amountCents: number;
  lineType: string;
};

type PlanSummary = {
  studentId: number;
  studentName: string;
  plan: { id: number; name: string; rateCents: number; cycle: string } | null;
  nextDueDate: string | null;
  nextDueCents: number | null;
  nextDueStatus: string | null;
};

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

      <InvoiceDetailSheet
        invoice={selectedInvoice}
        onClose={() => setSelectedInvoice(null)}
      />
    </div>
  );
}

/* ── Plan Summary Card ──────────────────────────────────────────── */

function PlanSummaryCard({ summaries, isLoading }: { summaries: PlanSummary[]; isLoading: boolean }) {
  const { t } = useI18n();

  const cycleLabel = (cycle: string) => {
    if (cycle === "monthly") return t("billing.plan_cycle_monthly");
    if (cycle === "weekly") return t("billing.plan_cycle_weekly");
    if (cycle === "annually") return t("billing.plan_cycle_annually");
    return `/${cycle}`;
  };

  if (isLoading) {
    return <div className="bg-card border border-card-border rounded-2xl p-4 animate-pulse h-24" />;
  }

  return (
    <div className="bg-card border border-card-border rounded-2xl overflow-hidden shadow-xs">
      <div className="flex items-center gap-2 px-4 pt-4 pb-3 border-b border-card-border">
        <CreditCard className="w-4 h-4 text-primary" />
        <span className="text-xs font-bold text-primary uppercase tracking-wider">
          {t("billing.plan_summary")}
        </span>
      </div>
      {summaries.length === 0 ? (
        <p className="px-4 py-4 text-sm text-muted-foreground">{t("billing.plan_none")}</p>
      ) : (
        <div className="divide-y divide-card-border">
          {summaries.map((s) => (
            <div key={s.studentId} className="px-4 py-3 flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-foreground truncate">{s.studentName}</p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {s.plan ? s.plan.name : t("billing.plan_none")}
                </p>
              </div>
              <div className="text-right shrink-0">
                {s.plan && (
                  <p className="text-base font-semibold text-foreground" style={{ fontFamily: "Fraunces, serif" }}>
                    {fmtCurrency(s.plan.rateCents)}
                    <span className="text-xs font-normal text-muted-foreground">{cycleLabel(s.plan.cycle)}</span>
                  </p>
                )}
                {s.nextDueDate && (
                  <div className="flex items-center justify-end gap-1 mt-1">
                    {s.nextDueStatus === "overdue"
                      ? <AlertCircle className="w-3 h-3 text-destructive" />
                      : <CalendarDays className="w-3 h-3 text-muted-foreground" />}
                    <span className={`text-xs ${s.nextDueStatus === "overdue" ? "text-destructive font-medium" : "text-muted-foreground"}`}>
                      {s.nextDueStatus === "overdue" ? t("billing.plan_overdue_badge") : t("billing.plan_next_due")}{" "}
                      {fmtDate(s.nextDueDate)}
                    </span>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ── Invoice Card (tappable) ────────────────────────────────────── */

function InvoiceCard({ invoice, onOpen }: { invoice: Invoice; onOpen: () => void }) {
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

/* ── Invoice Detail Sheet ───────────────────────────────────────── */

function InvoiceDetailSheet({ invoice, onClose }: { invoice: Invoice | null; onClose: () => void }) {
  const { t } = useI18n();
  const [copied, setCopied] = useState(false);

  const { data: lineItems, isLoading } = useQuery({
    queryKey: ["/api/invoices", invoice?.id, "line-items"],
    queryFn: async () => {
      const res = await fetch(`/api/invoices/${invoice!.id}/line-items`);
      return res.json() as Promise<LineItem[]>;
    },
    enabled: !!invoice,
  });

  const lineTypeIcon = (type: string) => {
    if (type === "tuition") return <BookOpen className="w-3.5 h-3.5 text-primary" />;
    if (type === "fee") return <Tag className="w-3.5 h-3.5 text-amber-600" />;
    return <Receipt className="w-3.5 h-3.5 text-muted-foreground" />;
  };

  const lineTypeLabel = (type: string) => {
    if (type === "tuition") return t("billing.invoice_line_tuition");
    if (type === "fee") return t("billing.invoice_line_fee");
    return t("billing.invoice_line_other");
  };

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

          {/* Status + student */}
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold text-foreground">{invoice.studentName}</p>
            </div>
            <StatusBadge status={invoice.status} />
          </div>

          {/* Line items */}
          <div>
            <p className="text-xs font-bold text-primary uppercase tracking-wider mb-2">
              {t("billing.invoice_line_items")}
            </p>
            {isLoading ? (
              <div className="space-y-2">
                <div className="h-10 bg-muted rounded-xl animate-pulse" />
                <div className="h-10 bg-muted rounded-xl animate-pulse" />
              </div>
            ) : (
              <div className="bg-muted/50 rounded-2xl divide-y divide-card-border overflow-hidden">
                {lineItems?.map((item) => (
                  <div key={item.id} className="flex items-center gap-3 px-4 py-3">
                    <div className="w-6 h-6 rounded-full bg-card flex items-center justify-center shrink-0 border border-card-border">
                      {lineTypeIcon(item.lineType)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-foreground truncate">{item.description}</p>
                      <p className="text-xs text-muted-foreground">{lineTypeLabel(item.lineType)}</p>
                    </div>
                    <p className="text-sm font-semibold text-foreground shrink-0">
                      {fmtCurrency(item.amountCents)}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Total */}
          <div className="flex items-center justify-between border-t border-card-border pt-4">
            <p className="text-sm font-bold text-foreground">{t("billing.invoice_total")}</p>
            <p className="text-xl font-bold text-foreground" style={{ fontFamily: "Fraunces, serif" }}>
              {fmtCurrency(invoice.totalCents)}
            </p>
          </div>

          {/* Due date */}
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

          {/* Payment reference */}
          {invoice.paymentReference && (
            <div>
              <p className="text-xs font-bold text-primary uppercase tracking-wider mb-2">
                {t("billing.invoice_payment_ref")}
              </p>
              <div className="flex items-center gap-3 bg-muted/50 rounded-2xl px-4 py-3">
                <div className="w-8 h-8 rounded-full bg-sage/10 flex items-center justify-center shrink-0">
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
