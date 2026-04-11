import { useQuery } from "@tanstack/react-query";
import { fmtCurrency, fmtDate } from "@/lib/fmt";
import { StatusBadge } from "@/components/StatusBadge";
import { ChevronRight, CreditCard, CalendarDays, AlertCircle } from "lucide-react";
import { EmptyState } from "@/components/EmptyState";
import { useI18n } from "@/lib/i18n";

const PARENT_ID = 1;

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

  const { data: invoices, isLoading: invoicesLoading } = useQuery({
    queryKey: ["/api/invoices", "parent", PARENT_ID],
    queryFn: async () => {
      const res = await fetch(`/api/invoices?parentId=${PARENT_ID}`);
      return res.json() as Promise<any[]>;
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
    ?.filter((i: any) => i.status === "due" || i.status === "overdue")
    .reduce((sum: number, i: any) => sum + i.totalCents, 0) ?? 0;

  const overdueCount = invoices?.filter((i: any) => i.status === "overdue").length ?? 0;

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="px-4 md:px-6 py-4 md:py-6 max-w-4xl space-y-4">

        {/* Plan Summary Card */}
        <PlanSummaryCard summaries={planSummaries ?? []} isLoading={plansLoading} />

        {/* Unpaid total hero banner */}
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
      {/* Header */}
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
              {/* Left: name + plan */}
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-foreground truncate">{s.studentName}</p>
                {s.plan ? (
                  <p className="text-xs text-muted-foreground mt-0.5">{s.plan.name}</p>
                ) : (
                  <p className="text-xs text-muted-foreground mt-0.5">{t("billing.plan_none")}</p>
                )}
              </div>

              {/* Right: rate + next due */}
              <div className="text-right shrink-0">
                {s.plan && (
                  <p className="text-base font-semibold text-foreground" style={{ fontFamily: "Fraunces, serif" }}>
                    {fmtCurrency(s.plan.rateCents)}
                    <span className="text-xs font-normal text-muted-foreground">{cycleLabel(s.plan.cycle)}</span>
                  </p>
                )}
                {s.nextDueDate && (
                  <div className="flex items-center justify-end gap-1 mt-1">
                    {s.nextDueStatus === "overdue" ? (
                      <AlertCircle className="w-3 h-3 text-destructive" />
                    ) : (
                      <CalendarDays className="w-3 h-3 text-muted-foreground" />
                    )}
                    <span className={`text-xs ${s.nextDueStatus === "overdue" ? "text-destructive font-medium" : "text-muted-foreground"}`}>
                      {s.nextDueStatus === "overdue"
                        ? t("billing.plan_overdue_badge")
                        : t("billing.plan_next_due")}
                      {" "}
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
