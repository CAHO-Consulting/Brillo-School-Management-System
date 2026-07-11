import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { fmtCurrency, fmtDate } from "@/lib/fmt";
import { useI18n } from "@/lib/i18n";
import { toast } from "@/hooks/use-toast";
import { Plus, Pencil } from "lucide-react";
import { StatusBadge } from "@/components/StatusBadge";
import type { BillingPlan, Invoice } from "@workspace/api-client-react";
import { StudentGenInvoiceSheet } from "./StudentGenInvoiceSheet";
import { EditInvoiceSheet } from "./EditInvoiceSheet";
import { ChangePlanSheet } from "./ChangePlanSheet";

export function BillingTab({ studentId, billingPlan }: {
  studentId: number;
  billingPlan: BillingPlan | null;
}) {
  const { t } = useI18n();
  const qc = useQueryClient();
  const [showGenerate, setShowGenerate]   = useState(false);
  const [editingInvoice, setEditingInvoice] = useState<Invoice | null>(null);
  const [statusFilter, setStatusFilter]   = useState<string>("due");
  const [showChangePlan, setShowChangePlan] = useState(false);

  const { data: invoices, isLoading } = useQuery({
    queryKey: ["/api/students/invoices", studentId],
    queryFn: async () => {
      const res = await fetch(`/api/students/${studentId}/invoices`);
      return res.json() as Promise<Invoice[]>;
    },
  });

  const all           = invoices ?? [];
  const dueCents      = all.filter((i) => i.status === "due").reduce((s: number, i: Invoice) => s + i.totalCents, 0);
  const overdueCents  = all.filter((i) => i.status === "overdue").reduce((s: number, i: Invoice) => s + i.totalCents, 0);
  const filtered      = statusFilter === "" ? all : all.filter((i) => i.status === statusFilter);

  const markPaid = useMutation({
    mutationFn: async (invoiceId: number) => {
      const res = await fetch(`/api/invoices/${invoiceId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "paid" }),
      });
      if (!res.ok) throw new Error("Failed");
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["/api/students/invoices", studentId] });
      toast({ title: t("billing.toast_marked_paid") });
    },
    onError: () => toast({ title: t("billing.toast_update_failed"), variant: "destructive" }),
  });

  function refreshInvoices() {
    qc.invalidateQueries({ queryKey: ["/api/students/invoices", studentId] });
  }

  return (
    <div className="space-y-4">
      <section>
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-xs font-bold text-primary uppercase tracking-wider">{t("students.billing_plan")}</h3>
          <button
            onClick={() => setShowChangePlan(true)}
            className="flex items-center gap-1 text-xs font-semibold text-primary bg-primary/10 hover:bg-primary/20 transition-colors px-2.5 py-1.5 rounded-xl"
          >
            {billingPlan ? t("billing.change_plan") : t("billing.assign_plan")}
          </button>
        </div>
        {billingPlan ? (
          <div className="bg-card border border-card-border rounded-2xl p-4">
            <div className="font-semibold text-sm text-foreground">{billingPlan.name}</div>
            <div className="text-xs text-muted-foreground mt-1">
              {fmtCurrency(billingPlan.rateCents)}
              {billingPlan.cycle === "monthly" ? t("billing.plan_cycle_monthly")
                : billingPlan.cycle === "weekly" ? t("billing.plan_cycle_weekly")
                : t("billing.plan_cycle_annually")}
              <span className="mx-1.5">·</span>
              <span className="text-primary/70">{t("billing.plan_template_note")}</span>
            </div>
          </div>
        ) : (
          <div className="bg-card border border-card-border rounded-2xl p-4 text-sm text-muted-foreground">
            {t("billing.plan_none")}
          </div>
        )}
      </section>

      <section>
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-xs font-bold text-primary uppercase tracking-wider">{t("billing.invoices")}</h3>
          <button
            onClick={() => setShowGenerate(true)}
            className="flex items-center gap-1 text-xs font-semibold text-primary bg-primary/10 hover:bg-primary/20 transition-colors px-2.5 py-1.5 rounded-xl"
          >
            <Plus className="w-3.5 h-3.5" />
            {t("billing.new_invoice")}
          </button>
        </div>

        {!isLoading && (
          <div className="grid grid-cols-2 gap-2 mb-3">
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3">
              <div className="text-xs font-medium text-amber-600 mb-1">{t("billing.due_label")}</div>
              <div className="text-lg font-bold text-amber-700">{fmtCurrency(dueCents)}</div>
            </div>
            <div className="bg-red-50 border border-red-200 rounded-2xl p-3">
              <div className="text-xs font-medium text-red-500 mb-1">{t("billing.overdue_label")}</div>
              <div className="text-lg font-bold text-red-600">{fmtCurrency(overdueCents)}</div>
            </div>
          </div>
        )}

        {!isLoading && (
          <div className="flex items-center gap-1.5 flex-wrap mb-3">
            {([
              { key: "",         label: t("common.all") },
              { key: "due",      label: t("status.due") },
              { key: "overdue",  label: t("status.overdue") },
              { key: "paid",     label: t("status.paid") },
              { key: "void",     label: t("status.void") },
            ] as const).map(({ key, label }) => (
              <button
                key={key}
                onClick={() => setStatusFilter(key)}
                className={[
                  "px-3 py-1 rounded-full text-xs font-semibold border transition-colors",
                  statusFilter === key
                    ? "bg-primary text-white border-primary"
                    : "bg-card text-muted-foreground border-card-border hover:bg-accent",
                ].join(" ")}
              >
                {label}
              </button>
            ))}
          </div>
        )}

        {isLoading ? (
          <div className="space-y-2">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="bg-card border border-card-border rounded-2xl p-4 animate-pulse h-16" />
            ))}
          </div>
        ) : filtered.length > 0 ? (
          <div className="space-y-2">
            {filtered.map((inv: Invoice) => (
              <div key={inv.id} className="bg-card border border-card-border rounded-2xl p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-foreground">{fmtCurrency(inv.totalCents)}</span>
                      <StatusBadge status={inv.status} />
                    </div>
                    <div className="text-xs text-muted-foreground mt-0.5">
                      {t("billing.invoice_issued", { date: fmtDate(inv.issuedDate) })}
                      {inv.dueDate && <> · {t("billing.invoice_due_on", { date: fmtDate(inv.dueDate) })}</>}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {inv.status === "due" && (
                      <button
                        onClick={() => setEditingInvoice(inv)}
                        className="w-7 h-7 flex items-center justify-center rounded-full hover:bg-accent text-muted-foreground transition-colors"
                        title={t("billing.edit_invoice")}
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                    )}
                    {(inv.status === "due" || inv.status === "overdue") && (
                      <button
                        onClick={() => markPaid.mutate(inv.id)}
                        disabled={markPaid.isPending}
                        className="text-xs font-medium text-secondary hover:underline disabled:opacity-50"
                      >
                        {t("billing.mark_paid")}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-card border border-card-border rounded-2xl p-4 text-center text-sm text-muted-foreground">
            {t("students.no_invoices")}
          </div>
        )}
      </section>

      {showGenerate && (
        <StudentGenInvoiceSheet
          studentId={studentId}
          onClose={() => setShowGenerate(false)}
          onCreated={() => { refreshInvoices(); setShowGenerate(false); }}
        />
      )}
      {editingInvoice && (
        <EditInvoiceSheet
          invoice={editingInvoice}
          onClose={() => setEditingInvoice(null)}
          onSaved={() => { refreshInvoices(); setEditingInvoice(null); }}
        />
      )}
      {showChangePlan && (
        <ChangePlanSheet
          studentId={studentId}
          onClose={() => setShowChangePlan(false)}
          onAssigned={() => {
            qc.invalidateQueries({ queryKey: ["/api/students/detail", studentId] });
            setShowChangePlan(false);
          }}
        />
      )}
    </div>
  );
}
