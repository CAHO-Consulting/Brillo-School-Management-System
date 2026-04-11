import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { fmtCurrency, fmtDate } from "@/lib/fmt";
import { StatusBadge } from "@/components/StatusBadge";
import { toast } from "@/hooks/use-toast";
import { EmptyState } from "@/components/EmptyState";
import { useI18n } from "@/lib/i18n";

export default function AdminBilling() {
  const { t } = useI18n();
  const [statusFilter, setStatusFilter] = useState<string>("");
  const qc = useQueryClient();

  const { data: invoices, isLoading } = useQuery({
    queryKey: ["/api/invoices", statusFilter],
    queryFn: async () => {
      const url = statusFilter ? `/api/invoices?status=${statusFilter}` : "/api/invoices";
      const res = await fetch(url);
      return res.json() as Promise<any[]>;
    },
  });

  const markPaid = useMutation({
    mutationFn: async (invoiceId: number) => {
      const res = await fetch(`/api/invoices/${invoiceId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "paid" }),
      });
      if (!res.ok) throw new Error("Failed to update");
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["/api/invoices"] });
      toast({ title: t("billing.toast_marked_paid") });
    },
    onError: () => toast({ title: t("billing.toast_update_failed"), variant: "destructive" }),
  });

  const totals = {
    due: invoices?.filter((i: any) => i.status === "due").reduce((s: number, i: any) => s + i.totalCents, 0) ?? 0,
    overdue: invoices?.filter((i: any) => i.status === "overdue").reduce((s: number, i: any) => s + i.totalCents, 0) ?? 0,
  };

  const STATUSES = ["", "due", "overdue", "paid", "void"];

  function filterLabel(s: string): string {
    if (s === "") return t("common.all");
    return t(`status.${s}`);
  }

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="px-4 md:px-6 py-4 md:py-6 max-w-5xl">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mb-4">
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3">
            <div className="text-xs text-amber-700 font-medium">{t("billing.due_label")}</div>
            <div className="text-xl font-bold text-amber-900" style={{ fontFamily: "Fraunces, serif" }}>
              {fmtCurrency(totals.due)}
            </div>
          </div>
          <div className="bg-destructive/10 border border-destructive/20 rounded-2xl p-3">
            <div className="text-xs text-destructive font-medium">{t("billing.overdue_label")}</div>
            <div className="text-xl font-bold text-destructive" style={{ fontFamily: "Fraunces, serif" }}>
              {fmtCurrency(totals.overdue)}
            </div>
          </div>
        </div>

        <div className="flex gap-2 mb-4 overflow-x-auto pb-1">
          {STATUSES.map((s) => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                statusFilter === s
                  ? "bg-primary text-primary-foreground border-primary"
                  : "bg-muted border-border text-muted-foreground"
              }`}
            >
              {filterLabel(s)}
            </button>
          ))}
        </div>

        {isLoading ? (
          <div className="space-y-3">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="bg-card border border-card-border rounded-2xl p-4 animate-pulse h-24" />
            ))}
          </div>
        ) : invoices && invoices.length > 0 ? (
          <div className="space-y-3">
            {invoices.map((inv: any) => (
              <div key={inv.id} className="bg-card border border-card-border rounded-2xl p-4 shadow-xs">
                <div className="flex items-start justify-between gap-3 mb-2">
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-semibold text-foreground">{inv.studentName}</div>
                    <div className="text-xs text-muted-foreground mt-0.5">
                      {t("common.due_date", { date: fmtDate(inv.dueDate) })} · {t("common.issued", { date: fmtDate(inv.issuedDate) })}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-base font-bold text-foreground">{fmtCurrency(inv.totalCents)}</div>
                    <StatusBadge status={inv.status} />
                  </div>
                </div>
                {(inv.status === "due" || inv.status === "overdue") && (
                  <button
                    onClick={() => markPaid.mutate(inv.id)}
                    disabled={markPaid.isPending}
                    className="w-full mt-2 py-2 bg-secondary/15 text-secondary rounded-xl text-sm font-medium hover:bg-secondary/25 transition-colors disabled:opacity-50"
                  >
                    {t("billing.mark_paid")}
                  </button>
                )}
              </div>
            ))}
          </div>
        ) : (
          <EmptyState type="invoices" message={t("billing.no_invoices")} />
        )}
      </div>
    </div>
  );
}
