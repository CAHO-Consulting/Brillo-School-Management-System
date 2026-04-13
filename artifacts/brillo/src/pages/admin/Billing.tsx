import { useState, useEffect, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { fmtCurrency, fmtDate, today } from "@/lib/fmt";
import { StatusBadge } from "@/components/StatusBadge";
import { toast } from "@/hooks/use-toast";
import { EmptyState } from "@/components/EmptyState";
import { useI18n } from "@/lib/i18n";
import { Plus, X, Check, ChevronRight, Search, Trash2, ArrowLeft } from "lucide-react";

/* ── Cycle metadata ────────────────────────────────────────────── */

const CYCLES = ["weekly", "biweekly", "monthly", "every6months", "annually"] as const;
type Cycle = typeof CYCLES[number];

const CYCLE_COLORS: Record<Cycle, string> = {
  weekly:       "bg-blue-100 text-blue-700 border-blue-200",
  biweekly:     "bg-violet-100 text-violet-700 border-violet-200",
  monthly:      "bg-emerald-100 text-emerald-700 border-emerald-200",
  every6months: "bg-orange-100 text-orange-700 border-orange-200",
  annually:     "bg-amber-100 text-amber-700 border-amber-200",
};

/* ── Main page ─────────────────────────────────────────────────── */

const TAB_LABELS = {
  invoices: "billing.invoices_tab",
  plans:    "billing.plans_tab",
  fees:     "billing.fees_tab",
} as const;

type BillingTab = keyof typeof TAB_LABELS;

export default function AdminBilling() {
  const { t } = useI18n();
  const [tab, setTab] = useState<BillingTab>("invoices");

  return (
    <div className="flex-1 overflow-y-auto flex flex-col">
      {/* Tab bar */}
      <div className="px-4 md:px-6 pt-4 pb-0">
        <div className="flex gap-1 bg-muted p-1 rounded-2xl w-fit mb-4">
          {(Object.keys(TAB_LABELS) as BillingTab[]).map((key) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={`px-4 py-2 rounded-xl text-sm font-medium transition-colors ${
                tab === key
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {t(TAB_LABELS[key] as any)}
            </button>
          ))}
        </div>
      </div>

      {tab === "invoices" && <InvoicesTab />}
      {tab === "plans"    && <PlansTab />}
      {tab === "fees"     && <FeesTab />}
    </div>
  );
}

/* ── Invoices tab (original content) ──────────────────────────── */

function InvoicesTab() {
  const { t } = useI18n();
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [showGenerate, setShowGenerate] = useState(false);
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
    due:     (invoices ?? []).filter((i: any) => i.status === "due").reduce((s: number, i: any) => s + i.totalCents, 0),
    overdue: (invoices ?? []).filter((i: any) => i.status === "overdue").reduce((s: number, i: any) => s + i.totalCents, 0),
  };

  const STATUSES = ["", "due", "overdue", "paid", "void"];

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="px-4 md:px-6 pb-6 max-w-5xl">
        {/* Summary cards */}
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

        {/* Status filter chips */}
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
              {s === "" ? t("common.all") : t(`status.${s}` as any)}
            </button>
          ))}
        </div>

        {/* Invoice list */}
        {isLoading ? (
          <div className="space-y-3">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="bg-card border border-card-border rounded-2xl p-4 animate-pulse h-24" />
            ))}
          </div>
        ) : invoices && invoices.length > 0 ? (
          <div className="space-y-3 pb-24">
            {invoices.map((inv: any) => (
              <div key={inv.id} className="bg-card border border-card-border rounded-2xl p-4 shadow-xs">
                <div className="flex items-start justify-between gap-3 mb-2">
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-semibold text-foreground">{inv.studentName}</div>
                    <div className="text-xs text-muted-foreground mt-0.5">
                      {t("common.due_date", { date: fmtDate(inv.dueDate) })} · {t("common.issued", { date: fmtDate(inv.issuedDate) })}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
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

      {/* FAB */}
      <button
        onClick={() => setShowGenerate(true)}
        aria-label={t("billing.generate_invoice")}
        className="fixed bottom-6 right-6 z-20 w-14 h-14 rounded-full bg-primary text-primary-foreground shadow-xl hover:bg-primary/90 active:scale-95 transition-all flex items-center justify-center"
      >
        <Plus className="w-6 h-6" />
      </button>

      {showGenerate && (
        <GenerateInvoiceSheet
          onClose={() => setShowGenerate(false)}
          onCreated={() => {
            qc.invalidateQueries({ queryKey: ["/api/invoices"] });
            setShowGenerate(false);
          }}
        />
      )}
    </div>
  );
}

/* ── Plans tab ─────────────────────────────────────────────────── */

function PlansTab() {
  const { t } = useI18n();
  const [showForm, setShowForm] = useState(false);

  const { data: plans, isLoading } = useQuery({
    queryKey: ["/api/billing-plans"],
    queryFn: async () => {
      const res = await fetch("/api/billing-plans");
      return res.json() as Promise<any[]>;
    },
  });

  function cycleLabel(cycle: string) {
    return t(`billing.cycle.${cycle}` as any) ?? cycle;
  }

  return (
    <div className="flex-1 overflow-y-auto relative">
      <div className="px-4 md:px-6 pb-24 max-w-3xl">
        {isLoading ? (
          <div className="space-y-3">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="bg-card border border-card-border rounded-2xl h-20 animate-pulse" />
            ))}
          </div>
        ) : plans && plans.length > 0 ? (
          <div className="space-y-3">
            {plans.map((plan: any) => (
              <PlanCard key={plan.id} plan={plan} cycleLabel={cycleLabel} />
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center mb-3">
              <span className="text-2xl">💳</span>
            </div>
            <p className="text-sm text-muted-foreground">{t("billing.plans_empty")}</p>
          </div>
        )}
      </div>

      {/* FAB */}
      <button
        onClick={() => setShowForm(true)}
        aria-label={t("billing.add_plan")}
        className="fixed bottom-6 right-6 z-20 w-14 h-14 rounded-full bg-primary text-primary-foreground shadow-xl hover:bg-primary/90 active:scale-95 transition-all flex items-center justify-center"
      >
        <Plus className="w-6 h-6" />
      </button>

      {showForm && (
        <NewBillingPlanSheet onClose={() => setShowForm(false)} />
      )}
    </div>
  );
}

/* ── Plan card ─────────────────────────────────────────────────── */

function PlanCard({ plan, cycleLabel }: { plan: any; cycleLabel: (c: string) => string }) {
  const { t } = useI18n();
  const cycle = plan.cycle as Cycle;
  const colorCls = CYCLE_COLORS[cycle] ?? "bg-muted text-muted-foreground border-border";

  return (
    <div className="bg-card border border-card-border rounded-2xl p-4 shadow-xs">
      <div className="flex items-center justify-between gap-3">
        <div className="flex-1 min-w-0">
          <div className="text-sm font-semibold text-foreground">{plan.name}</div>
          <div className="text-xl font-bold text-foreground mt-1" style={{ fontFamily: "Fraunces, serif" }}>
            {fmtCurrency(plan.rateCents)}
            <span className="text-sm font-normal text-muted-foreground ml-1">
              {t("billing.per_cycle", { cycle: cycleLabel(plan.cycle) })}
            </span>
          </div>
        </div>
        <span className={`shrink-0 text-xs font-semibold px-2.5 py-1 rounded-full border ${colorCls}`}>
          {cycleLabel(plan.cycle)}
        </span>
      </div>
    </div>
  );
}

/* ── Add billing plan sheet ────────────────────────────────────── */

const INPUT_CLS =
  "w-full bg-muted border border-border rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 placeholder:text-muted-foreground";

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-xs font-medium text-muted-foreground mb-1.5">{label}</label>
      {children}
      {error && <p className="text-xs text-destructive mt-1">{error}</p>}
    </div>
  );
}

function NewBillingPlanSheet({ onClose }: { onClose: () => void }) {
  const { t } = useI18n();
  const qc = useQueryClient();

  const [name, setName] = useState("");
  const [rateDollars, setRateDollars] = useState("");
  const [cycle, setCycle] = useState<Cycle>("monthly");
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose]);

  const mutation = useMutation({
    mutationFn: async (body: { name: string; rateCents: number; cycle: string }) => {
      const res = await fetch("/api/billing-plans", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["/api/billing-plans"] });
      toast({ title: t("billing.toast_plan_added") });
      onClose();
    },
    onError: () => toast({ title: t("billing.toast_plan_failed"), variant: "destructive" }),
  });

  function validate() {
    const errs: Record<string, string> = {};
    if (!name.trim()) errs.name = t("billing.err_plan_name");
    const dollars = parseFloat(rateDollars);
    if (!rateDollars || isNaN(dollars) || dollars <= 0) errs.rate = t("billing.err_rate");
    setErrors(errs);
    return Object.keys(errs).length === 0;
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!validate()) return;
    mutation.mutate({
      name: name.trim(),
      rateCents: Math.round(parseFloat(rateDollars) * 100),
      cycle,
    });
  }

  return (
    <div className="fixed inset-0 z-30 flex flex-col justify-end">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />

      {/* Sheet */}
      <div className="relative bg-background rounded-t-3xl shadow-2xl max-h-[85dvh] flex flex-col overflow-hidden">
        {/* Handle + header */}
        <div className="px-5 pt-4 pb-3 border-b border-border shrink-0">
          <div className="w-10 h-1 bg-border rounded-full mx-auto mb-4" />
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-foreground" style={{ fontFamily: "Fraunces, serif" }}>
              {t("billing.new_plan")}
            </h2>
            <button
              onClick={onClose}
              className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-accent transition-colors text-muted-foreground"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="overflow-y-auto flex-1 px-5 py-4 space-y-4">
          {/* Plan name */}
          <Field label={t("billing.plan_name")} error={errors.name}>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Full-Time Monthly"
              className={INPUT_CLS}
            />
          </Field>

          {/* Rate */}
          <Field label={t("billing.rate_dollars")} error={errors.rate}>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm font-medium">$</span>
              <input
                type="number"
                min="0"
                step="0.01"
                value={rateDollars}
                onChange={(e) => setRateDollars(e.target.value)}
                placeholder="1800.00"
                className={`${INPUT_CLS} pl-7`}
              />
            </div>
          </Field>

          {/* Cycle */}
          <Field label={t("billing.cycle")} error={errors.cycle}>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {CYCLES.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCycle(c)}
                  className={`py-2.5 px-3 rounded-xl border text-sm font-medium transition-colors text-left ${
                    cycle === c
                      ? "bg-primary/10 border-primary text-primary"
                      : "border-border text-muted-foreground hover:border-primary/40 hover:text-foreground"
                  }`}
                >
                  <div className="flex items-center gap-1.5">
                    {cycle === c && <Check className="w-3.5 h-3.5 shrink-0" />}
                    {t(`billing.cycle.${c}` as any)}
                  </div>
                </button>
              ))}
            </div>
          </Field>

          {/* Preview */}
          {name.trim() && rateDollars && parseFloat(rateDollars) > 0 && (
            <div className="bg-primary/5 border border-primary/15 rounded-2xl p-4">
              <div className="text-xs text-muted-foreground mb-1">Preview</div>
              <div className="text-sm font-semibold text-foreground">{name.trim()}</div>
              <div className="text-lg font-bold text-foreground mt-0.5" style={{ fontFamily: "Fraunces, serif" }}>
                {rateDollars ? fmtCurrency(Math.round(parseFloat(rateDollars) * 100)) : "—"}
                <span className="text-xs font-normal text-muted-foreground ml-1">
                  / {t(`billing.cycle.${cycle}` as any)}
                </span>
              </div>
            </div>
          )}

          {/* Submit */}
          <button
            type="submit"
            disabled={mutation.isPending}
            className="w-full py-3 rounded-2xl bg-primary text-primary-foreground font-semibold text-sm hover:bg-primary/90 disabled:opacity-60 transition-colors"
          >
            {mutation.isPending ? t("common.loading") : t("billing.add_plan")}
          </button>

          <div className="pb-safe h-4" />
        </form>
      </div>
    </div>
  );
}

/* ── Fees tab ──────────────────────────────────────────────────── */

const FEE_TYPE_COLORS: Record<string, string> = {
  one_time:  "bg-amber-100 text-amber-700 border-amber-200",
  recurring: "bg-emerald-100 text-emerald-700 border-emerald-200",
};

function FeesTab() {
  const { t } = useI18n();
  const [showForm, setShowForm] = useState(false);

  const { data: fees, isLoading } = useQuery({
    queryKey: ["/api/fee-plans"],
    queryFn: async () => {
      const res = await fetch("/api/fee-plans");
      return res.json() as Promise<any[]>;
    },
  });

  function cycleLabel(cycle: string | null) {
    if (!cycle) return null;
    return t(`billing.cycle.${cycle}` as any) ?? cycle;
  }

  function feeTypeLabel(feeType: string) {
    return t(`billing.fee_type.${feeType}` as any) ?? feeType;
  }

  return (
    <div className="flex-1 overflow-y-auto relative">
      <div className="px-4 md:px-6 pb-24 max-w-3xl">
        {isLoading ? (
          <div className="space-y-3">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="bg-card border border-card-border rounded-2xl h-20 animate-pulse" />
            ))}
          </div>
        ) : fees && fees.length > 0 ? (
          <div className="space-y-3">
            {fees.map((fee: any) => (
              <FeeCard
                key={fee.id}
                fee={fee}
                feeTypeLabel={feeTypeLabel}
                cycleLabel={cycleLabel}
              />
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center mb-3">
              <span className="text-2xl">🏷️</span>
            </div>
            <p className="text-sm text-muted-foreground">{t("billing.fees_empty")}</p>
          </div>
        )}
      </div>

      {/* FAB */}
      <button
        onClick={() => setShowForm(true)}
        aria-label={t("billing.add_fee")}
        className="fixed bottom-6 right-6 z-20 w-14 h-14 rounded-full bg-primary text-primary-foreground shadow-xl hover:bg-primary/90 active:scale-95 transition-all flex items-center justify-center"
      >
        <Plus className="w-6 h-6" />
      </button>

      {showForm && (
        <NewFeeSheet onClose={() => setShowForm(false)} />
      )}
    </div>
  );
}

/* ── Fee card ──────────────────────────────────────────────────── */

function FeeCard({
  fee,
  feeTypeLabel,
  cycleLabel,
}: {
  fee: any;
  feeTypeLabel: (t: string) => string;
  cycleLabel: (c: string | null) => string | null;
}) {
  const colorCls = FEE_TYPE_COLORS[fee.feeType] ?? "bg-muted text-muted-foreground border-border";
  const cycle = fee.recurrenceCycle ? cycleLabel(fee.recurrenceCycle) : null;

  return (
    <div className="bg-card border border-card-border rounded-2xl p-4 shadow-xs">
      <div className="flex items-center justify-between gap-3">
        <div className="flex-1 min-w-0">
          <div className="text-sm font-semibold text-foreground">{fee.name}</div>
          <div className="flex items-baseline gap-1.5 mt-1">
            <span className="text-xl font-bold text-foreground" style={{ fontFamily: "Fraunces, serif" }}>
              {fmtCurrency(fee.amountCents)}
            </span>
            {cycle && (
              <span className="text-xs text-muted-foreground">/ {cycle}</span>
            )}
          </div>
        </div>
        <span className={`shrink-0 text-xs font-semibold px-2.5 py-1 rounded-full border ${colorCls}`}>
          {feeTypeLabel(fee.feeType)}
        </span>
      </div>
    </div>
  );
}

/* ── Add fee sheet ─────────────────────────────────────────────── */

function NewFeeSheet({ onClose }: { onClose: () => void }) {
  const { t } = useI18n();
  const qc = useQueryClient();

  const [name, setName] = useState("");
  const [amountDollars, setAmountDollars] = useState("");
  const [feeType, setFeeType] = useState<"one_time" | "recurring">("one_time");
  const [recurrenceCycle, setRecurrenceCycle] = useState<Cycle>("monthly");
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose]);

  const mutation = useMutation({
    mutationFn: async (body: object) => {
      const res = await fetch("/api/fee-plans", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["/api/fee-plans"] });
      toast({ title: t("billing.toast_fee_added") });
      onClose();
    },
    onError: () => toast({ title: t("billing.toast_fee_failed"), variant: "destructive" }),
  });

  function validate() {
    const errs: Record<string, string> = {};
    if (!name.trim()) errs.name = t("billing.err_fee_name");
    const dollars = parseFloat(amountDollars);
    if (!amountDollars || isNaN(dollars) || dollars <= 0) errs.amount = t("billing.err_amount");
    setErrors(errs);
    return Object.keys(errs).length === 0;
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!validate()) return;
    mutation.mutate({
      name: name.trim(),
      amountCents: Math.round(parseFloat(amountDollars) * 100),
      feeType,
      recurrenceCycle: feeType === "recurring" ? recurrenceCycle : null,
    });
  }

  return (
    <div className="fixed inset-0 z-30 flex flex-col justify-end">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />

      {/* Sheet */}
      <div className="relative bg-background rounded-t-3xl shadow-2xl max-h-[90dvh] flex flex-col overflow-hidden">
        {/* Handle + header */}
        <div className="px-5 pt-4 pb-3 border-b border-border shrink-0">
          <div className="w-10 h-1 bg-border rounded-full mx-auto mb-4" />
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-foreground" style={{ fontFamily: "Fraunces, serif" }}>
              {t("billing.new_fee")}
            </h2>
            <button
              onClick={onClose}
              className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-accent transition-colors text-muted-foreground"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="overflow-y-auto flex-1 px-5 py-4 space-y-4">
          {/* Fee name */}
          <Field label={t("billing.fee_name")} error={errors.name}>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Late Pickup Fee"
              className={INPUT_CLS}
            />
          </Field>

          {/* Amount */}
          <Field label={t("billing.amount_dollars")} error={errors.amount}>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm font-medium">$</span>
              <input
                type="number"
                min="0"
                step="0.01"
                value={amountDollars}
                onChange={(e) => setAmountDollars(e.target.value)}
                placeholder="25.00"
                className={`${INPUT_CLS} pl-7`}
              />
            </div>
          </Field>

          {/* Fee type toggle */}
          <Field label={t("billing.fee_type")}>
            <div className="flex gap-2">
              {(["one_time", "recurring"] as const).map((ft) => (
                <button
                  key={ft}
                  type="button"
                  onClick={() => setFeeType(ft)}
                  className={`flex-1 py-2.5 px-3 rounded-xl border text-sm font-medium transition-colors flex items-center justify-center gap-1.5 ${
                    feeType === ft
                      ? "bg-primary/10 border-primary text-primary"
                      : "border-border text-muted-foreground hover:border-primary/40 hover:text-foreground"
                  }`}
                >
                  {feeType === ft && <Check className="w-3.5 h-3.5 shrink-0" />}
                  {t(`billing.fee_type.${ft}` as any)}
                </button>
              ))}
            </div>
          </Field>

          {/* Recurrence cycle (only when recurring) */}
          {feeType === "recurring" && (
            <Field label={t("billing.recurrence_cycle")} error={errors.recurrence}>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {CYCLES.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setRecurrenceCycle(c)}
                    className={`py-2.5 px-3 rounded-xl border text-sm font-medium transition-colors text-left ${
                      recurrenceCycle === c
                        ? "bg-primary/10 border-primary text-primary"
                        : "border-border text-muted-foreground hover:border-primary/40 hover:text-foreground"
                    }`}
                  >
                    <div className="flex items-center gap-1.5">
                      {recurrenceCycle === c && <Check className="w-3.5 h-3.5 shrink-0" />}
                      {t(`billing.cycle.${c}` as any)}
                    </div>
                  </button>
                ))}
              </div>
            </Field>
          )}

          {/* Live preview */}
          {name.trim() && amountDollars && parseFloat(amountDollars) > 0 && (
            <div className="bg-primary/5 border border-primary/15 rounded-2xl p-4">
              <div className="text-xs text-muted-foreground mb-1">Preview</div>
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-sm font-semibold text-foreground">{name.trim()}</div>
                  <div className="flex items-baseline gap-1.5 mt-0.5">
                    <span className="text-lg font-bold text-foreground" style={{ fontFamily: "Fraunces, serif" }}>
                      {fmtCurrency(Math.round(parseFloat(amountDollars) * 100))}
                    </span>
                    {feeType === "recurring" && (
                      <span className="text-xs text-muted-foreground">
                        / {t(`billing.cycle.${recurrenceCycle}` as any)}
                      </span>
                    )}
                  </div>
                </div>
                <span className={`text-xs font-semibold px-2.5 py-1 rounded-full border ${FEE_TYPE_COLORS[feeType]}`}>
                  {t(`billing.fee_type.${feeType}` as any)}
                </span>
              </div>
            </div>
          )}

          {/* Submit */}
          <button
            type="submit"
            disabled={mutation.isPending}
            className="w-full py-3 rounded-2xl bg-primary text-primary-foreground font-semibold text-sm hover:bg-primary/90 disabled:opacity-60 transition-colors"
          >
            {mutation.isPending ? t("common.loading") : t("billing.add_fee")}
          </button>

          <div className="pb-safe h-4" />
        </form>
      </div>
    </div>
  );
}

/* ── Generate Invoice — 4-step sheet ───────────────────────────── */

interface CustomLine {
  id: number;
  description: string;
  amountCents: number;
}

function GenerateInvoiceSheet({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: () => void;
}) {
  const { t } = useI18n();
  const TOTAL_STEPS = 4;

  const [step, setStep] = useState(1);
  const [search, setSearch] = useState("");
  const [selectedStudent, setSelectedStudent] = useState<any | null>(null);
  const [selectedPlan, setSelectedPlan]       = useState<any | null>(null);
  const [addedFeeIds, setAddedFeeIds]         = useState<Set<number>>(new Set());
  const [customLines, setCustomLines]         = useState<CustomLine[]>([]);
  const [customDesc, setCustomDesc]           = useState("");
  const [customAmount, setCustomAmount]       = useState("");
  const [dueDate, setDueDate]                 = useState(today());

  const { data: students }  = useQuery({ queryKey: ["/api/students"],      queryFn: async () => (await fetch("/api/students")).json()      as Promise<any[]> });
  const { data: plans }     = useQuery({ queryKey: ["/api/billing-plans"], queryFn: async () => (await fetch("/api/billing-plans")).json() as Promise<any[]> });
  const { data: feePlans }  = useQuery({ queryKey: ["/api/fee-plans"],     queryFn: async () => (await fetch("/api/fee-plans")).json()     as Promise<any[]> });

  const filteredStudents = (students ?? []).filter((s: any) =>
    `${s.firstName} ${s.lastName}`.toLowerCase().includes(search.toLowerCase())
  );

  const selectedFees  = (feePlans ?? []).filter((f: any) => addedFeeIds.has(f.id));
  const tuitionCents  = selectedPlan?.rateCents ?? 0;
  const feeCents      = selectedFees.reduce((s: number, f: any) => s + f.amountCents, 0);
  const customCents   = customLines.reduce((s, l) => s + l.amountCents, 0);
  const totalCents    = tuitionCents + feeCents + customCents;

  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [onClose]);

  const mutation = useMutation({
    mutationFn: async () => {
      const additionalLineItems = [
        ...selectedFees.map((f: any) => ({ description: f.name, amountCents: f.amountCents, lineType: "fee"   as const })),
        ...customLines.map((l)        => ({ description: l.description, amountCents: l.amountCents, lineType: "other" as const })),
      ];
      const res = await fetch("/api/invoices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ studentId: selectedStudent!.id, billingPlanId: selectedPlan!.id, dueDate, additionalLineItems }),
      });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    onSuccess: () => { toast({ title: t("billing.toast_invoice_created") }); onCreated(); },
    onError:   () =>   toast({ title: t("billing.toast_invoice_failed"), variant: "destructive" }),
  });

  function handleAddCustomLine() {
    const amount = parseFloat(customAmount);
    if (!customDesc.trim() || isNaN(amount) || amount <= 0) return;
    setCustomLines((prev) => [...prev, { id: Date.now(), description: customDesc.trim(), amountCents: Math.round(amount * 100) }]);
    setCustomDesc(""); setCustomAmount("");
  }

  const canAdvance = () => {
    if (step === 1) return !!selectedStudent;
    if (step === 2) return !!selectedPlan;
    if (step === 3) return !!dueDate;
    return true;
  };

  const STEP_LABELS = [
    t("billing.step_student"),
    t("billing.step_plan"),
    t("billing.step_line_items"),
    t("billing.step_review"),
  ];

  return (
    <div className="fixed inset-0 z-30 flex flex-col justify-end">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-background rounded-t-3xl shadow-2xl flex flex-col" style={{ maxHeight: "92dvh" }}>
        {/* Handle */}
        <div className="w-10 h-1 bg-border rounded-full mx-auto mt-3 shrink-0" />

        {/* Header */}
        <div className="px-5 pt-3 pb-2 border-b border-border shrink-0">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              {step > 1 && (
                <button onClick={() => setStep((s) => s - 1)} className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-accent text-muted-foreground">
                  <ArrowLeft className="w-4 h-4" />
                </button>
              )}
              <div>
                <h2 className="text-base font-semibold text-foreground" style={{ fontFamily: "Fraunces, serif" }}>
                  {t("billing.generate_invoice")}
                </h2>
                <p className="text-xs text-muted-foreground">{STEP_LABELS[step - 1]}</p>
              </div>
            </div>
            <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-accent text-muted-foreground">
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Step progress dots */}
          <div className="flex gap-1.5 mt-3">
            {Array.from({ length: TOTAL_STEPS }).map((_, i) => (
              <div
                key={i}
                className={`h-1.5 rounded-full transition-all duration-300 ${i < step ? "bg-primary" : "bg-muted"} ${i === step - 1 ? "flex-1" : "w-5"}`}
              />
            ))}
          </div>
        </div>

        {/* Body */}
        <div className="overflow-y-auto flex-1 px-5 py-4">
          {step === 1 && (
            <GenStepStudent
              search={search} setSearch={setSearch}
              students={filteredStudents}
              selected={selectedStudent}
              onSelect={(s) => { setSelectedStudent(s); setStep(2); }}
            />
          )}
          {step === 2 && (
            <GenStepPlan
              plans={plans ?? []}
              selected={selectedPlan}
              onSelect={(p) => { setSelectedPlan(p); setStep(3); }}
            />
          )}
          {step === 3 && (
            <GenStepLineItems
              tuitionPlan={selectedPlan}
              feePlans={feePlans ?? []}
              addedFeeIds={addedFeeIds}
              onToggleFee={(id) => setAddedFeeIds((prev) => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n; })}
              customLines={customLines}
              onRemoveCustom={(id) => setCustomLines((prev) => prev.filter((l) => l.id !== id))}
              customDesc={customDesc} setCustomDesc={setCustomDesc}
              customAmount={customAmount} setCustomAmount={setCustomAmount}
              onAddCustom={handleAddCustomLine}
              dueDate={dueDate} setDueDate={setDueDate}
              totalCents={totalCents}
            />
          )}
          {step === 4 && (
            <GenStepReview
              student={selectedStudent}
              plan={selectedPlan}
              selectedFees={selectedFees}
              customLines={customLines}
              dueDate={dueDate}
              totalCents={totalCents}
            />
          )}
        </div>

        {/* Footer */}
        <div className="px-5 pt-3 pb-5 border-t border-border shrink-0">
          {step < TOTAL_STEPS ? (
            <button
              onClick={() => setStep((s) => s + 1)}
              disabled={!canAdvance()}
              className="w-full py-3 rounded-2xl bg-primary text-primary-foreground font-semibold text-sm hover:bg-primary/90 disabled:opacity-40 transition-colors flex items-center justify-center gap-2"
            >
              {t("billing.next")} <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              onClick={() => mutation.mutate()}
              disabled={mutation.isPending || !dueDate}
              className="w-full py-3 rounded-2xl bg-primary text-primary-foreground font-semibold text-sm hover:bg-primary/90 disabled:opacity-40 transition-colors"
            >
              {mutation.isPending ? t("common.loading") : t("billing.generate_btn")}
            </button>
          )}
          <div className="pb-safe h-1" />
        </div>
      </div>
    </div>
  );
}

/* ── Step 1: Student picker ─────────────────────────────────────── */

function GenStepStudent({
  search, setSearch, students, selected, onSelect,
}: {
  search: string; setSearch: (v: string) => void;
  students: any[]; selected: any | null;
  onSelect: (s: any) => void;
}) {
  const { t } = useI18n();
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => { inputRef.current?.focus(); }, []);

  return (
    <div className="space-y-3">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <input
          ref={inputRef}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t("billing.student_search_placeholder")}
          className={`${INPUT_CLS} pl-9`}
        />
      </div>

      {students.length === 0 ? (
        <p className="text-sm text-muted-foreground py-6 text-center">{t("billing.no_students_found")}</p>
      ) : (
        <div className="space-y-2">
          {students.map((s: any) => (
            <button
              key={s.id}
              onClick={() => onSelect(s)}
              className={`w-full text-left px-4 py-3 rounded-2xl border transition-colors flex items-center justify-between gap-3 ${
                selected?.id === s.id
                  ? "bg-primary/10 border-primary"
                  : "bg-card border-card-border hover:border-primary/40"
              }`}
            >
              <div>
                <div className="text-sm font-semibold text-foreground">{s.firstName} {s.lastName}</div>
                {s.classroomName && (
                  <div className="text-xs text-muted-foreground mt-0.5">{t("billing.classroom_label", { name: s.classroomName })}</div>
                )}
              </div>
              {selected?.id === s.id && <Check className="w-4 h-4 text-primary shrink-0" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/* ── Step 2: Plan picker ────────────────────────────────────────── */

function GenStepPlan({
  plans, selected, onSelect,
}: {
  plans: any[]; selected: any | null; onSelect: (p: any) => void;
}) {
  const { t } = useI18n();

  return (
    <div className="space-y-2">
      {plans.map((p: any) => {
        const cycle = p.cycle as Cycle;
        const colorCls = CYCLE_COLORS[cycle] ?? "bg-muted text-muted-foreground border-border";
        const isSelected = selected?.id === p.id;
        return (
          <button
            key={p.id}
            onClick={() => onSelect(p)}
            className={`w-full text-left px-4 py-3 rounded-2xl border transition-colors ${
              isSelected ? "bg-primary/10 border-primary" : "bg-card border-card-border hover:border-primary/40"
            }`}
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex-1 min-w-0">
                <div className="text-sm font-semibold text-foreground">{p.name}</div>
                <div className="text-base font-bold text-foreground mt-0.5" style={{ fontFamily: "Fraunces, serif" }}>
                  {fmtCurrency(p.rateCents)}
                  <span className="text-xs font-normal text-muted-foreground ml-1">
                    {t("billing.per_cycle", { cycle: t(`billing.cycle.${p.cycle}` as any) ?? p.cycle })}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className={`text-xs font-semibold px-2.5 py-1 rounded-full border ${colorCls}`}>
                  {t(`billing.cycle.${cycle}` as any) ?? cycle}
                </span>
                {isSelected && <Check className="w-4 h-4 text-primary" />}
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
}

/* ── Step 3: Line items ─────────────────────────────────────────── */

function GenStepLineItems({
  tuitionPlan, feePlans, addedFeeIds, onToggleFee,
  customLines, onRemoveCustom,
  customDesc, setCustomDesc, customAmount, setCustomAmount, onAddCustom,
  dueDate, setDueDate, totalCents,
}: {
  tuitionPlan: any; feePlans: any[];
  addedFeeIds: Set<number>; onToggleFee: (id: number) => void;
  customLines: CustomLine[]; onRemoveCustom: (id: number) => void;
  customDesc: string; setCustomDesc: (v: string) => void;
  customAmount: string; setCustomAmount: (v: string) => void;
  onAddCustom: () => void;
  dueDate: string; setDueDate: (v: string) => void;
  totalCents: number;
}) {
  const { t } = useI18n();

  return (
    <div className="space-y-5">
      {/* Tuition — read-only */}
      <section>
        <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">{t("billing.line_tuition")}</div>
        <div className="bg-primary/5 border border-primary/20 rounded-2xl px-4 py-3 flex items-center justify-between">
          <span className="text-sm font-medium text-foreground">{tuitionPlan?.name} Tuition</span>
          <span className="text-sm font-bold text-foreground" style={{ fontFamily: "Fraunces, serif" }}>
            {fmtCurrency(tuitionPlan?.rateCents ?? 0)}
          </span>
        </div>
      </section>

      {/* Optional fee plans */}
      {feePlans.length > 0 && (
        <section>
          <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">{t("billing.line_optional_fees")}</div>
          <div className="space-y-2">
            {feePlans.map((f: any) => {
              const on = addedFeeIds.has(f.id);
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => onToggleFee(f.id)}
                  className={`w-full text-left px-4 py-3 rounded-2xl border transition-colors flex items-center justify-between gap-3 ${
                    on ? "bg-secondary/10 border-secondary" : "bg-card border-card-border hover:border-secondary/40"
                  }`}
                >
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium text-foreground">{f.name}</div>
                    <div className="text-xs text-muted-foreground mt-0.5">
                      {f.feeType === "recurring" && f.recurrenceCycle ? `Recurring · ${f.recurrenceCycle}` : "One-time"}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-sm font-semibold text-foreground" style={{ fontFamily: "Fraunces, serif" }}>
                      {fmtCurrency(f.amountCents)}
                    </span>
                    <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-colors ${
                      on ? "bg-secondary border-secondary" : "border-muted-foreground/40"
                    }`}>
                      {on && <Check className="w-3 h-3 text-white" />}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Custom line items */}
      <section>
        <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">{t("billing.line_custom_charge")}</div>
        {customLines.length > 0 && (
          <div className="space-y-2 mb-2">
            {customLines.map((l) => (
              <div key={l.id} className="flex items-center justify-between px-4 py-3 bg-card border border-card-border rounded-2xl">
                <span className="text-sm text-foreground">{l.description}</span>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-sm font-semibold text-foreground" style={{ fontFamily: "Fraunces, serif" }}>
                    {fmtCurrency(l.amountCents)}
                  </span>
                  <button onClick={() => onRemoveCustom(l.id)} className="text-muted-foreground hover:text-destructive transition-colors">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
        <div className="flex gap-2">
          <input
            value={customDesc}
            onChange={(e) => setCustomDesc(e.target.value)}
            placeholder={t("billing.custom_desc_placeholder")}
            className={`${INPUT_CLS} flex-1`}
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); onAddCustom(); } }}
          />
          <div className="relative w-24 shrink-0">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">$</span>
            <input
              type="number" min="0" step="0.01"
              value={customAmount}
              onChange={(e) => setCustomAmount(e.target.value)}
              placeholder="0.00"
              className={`${INPUT_CLS} pl-6 pr-2`}
              onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); onAddCustom(); } }}
            />
          </div>
          <button
            type="button"
            onClick={onAddCustom}
            className="shrink-0 px-3 py-2 rounded-xl bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 transition-colors"
          >
            {t("billing.custom_add_btn")}
          </button>
        </div>
      </section>

      {/* Due date */}
      <section>
        <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">{t("billing.due_date")}</div>
        <input
          type="date"
          value={dueDate}
          onChange={(e) => setDueDate(e.target.value)}
          className={INPUT_CLS}
        />
      </section>

      {/* Running total */}
      <div className="bg-muted rounded-2xl px-4 py-3 flex items-center justify-between">
        <span className="text-sm font-semibold text-foreground">{t("billing.invoice_total")}</span>
        <span className="text-xl font-bold text-primary" style={{ fontFamily: "Fraunces, serif" }}>
          {fmtCurrency(totalCents)}
        </span>
      </div>
    </div>
  );
}

/* ── Step 4: Review ─────────────────────────────────────────────── */

function GenStepReview({
  student, plan, selectedFees, customLines, dueDate, totalCents,
}: {
  student: any; plan: any;
  selectedFees: any[]; customLines: CustomLine[];
  dueDate: string; totalCents: number;
}) {
  const { t } = useI18n();

  const allLines = [
    { description: `${plan?.name} Tuition`, amountCents: plan?.rateCents ?? 0 },
    ...selectedFees.map((f: any) => ({ description: f.name, amountCents: f.amountCents })),
    ...customLines.map((l)        => ({ description: l.description, amountCents: l.amountCents })),
  ];

  return (
    <div className="space-y-4">
      {/* Student + due date */}
      <div className="bg-card border border-card-border rounded-2xl px-4 py-3 space-y-2">
        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">{t("billing.step_student")}</span>
          <span className="font-semibold text-foreground">{student?.firstName} {student?.lastName}</span>
        </div>
        {student?.classroomName && (
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Classroom</span>
            <span className="text-foreground">{student.classroomName}</span>
          </div>
        )}
        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">{t("billing.due_date")}</span>
          <span className="font-semibold text-foreground">{fmtDate(dueDate)}</span>
        </div>
      </div>

      {/* Line items table */}
      <div>
        <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">{t("billing.step_line_items")}</div>
        <div className="bg-card border border-card-border rounded-2xl overflow-hidden">
          {allLines.map((line, i) => (
            <div key={i} className={`flex items-center justify-between px-4 py-3 ${i < allLines.length - 1 ? "border-b border-border" : ""}`}>
              <span className="text-sm text-foreground">{line.description}</span>
              <span className="text-sm font-semibold text-foreground" style={{ fontFamily: "Fraunces, serif" }}>
                {fmtCurrency(line.amountCents)}
              </span>
            </div>
          ))}
          {/* Total row */}
          <div className="flex items-center justify-between px-4 py-3 bg-primary/5 border-t border-primary/15">
            <span className="text-sm font-bold text-foreground">{t("billing.invoice_total")}</span>
            <span className="text-lg font-bold text-primary" style={{ fontFamily: "Fraunces, serif" }}>
              {fmtCurrency(totalCents)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

