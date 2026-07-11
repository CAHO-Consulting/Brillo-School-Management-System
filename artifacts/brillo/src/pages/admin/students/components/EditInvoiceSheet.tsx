import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { fmtCurrency, fmtDate, today } from "@/lib/fmt";
import { useI18n } from "@/lib/i18n";
import { toast } from "@/hooks/use-toast";
import { Trash2, X } from "lucide-react";
import type { Invoice, InvoiceLineItem, FeePlan } from "@workspace/api-client-react";
import type { InvCustomLine } from "../types";
import { INV_INPUT_CLS } from "./inv-constants";
import { InvFeePlanToggleList } from "./InvFeePlanToggleList";
import { InvCustomLineEditor } from "./InvCustomLineEditor";

export function EditInvoiceSheet({ invoice, onClose, onSaved }: {
  invoice: Invoice;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { t } = useI18n();
  const [dueDate, setDueDate]             = useState<string>(invoice.dueDate ?? today());
  const [existingLines, setExistingLines] = useState<InvCustomLine[]>([]);
  const [addedFeeIds, setAddedFeeIds]     = useState<Set<number>>(new Set());
  const [customLines, setCustomLines]     = useState<InvCustomLine[]>([]);
  const [customDesc, setCustomDesc]       = useState("");
  const [customAmount, setCustomAmount]   = useState("");
  const [tuitionCents, setTuitionCents]   = useState(0);
  const [linesLoaded, setLinesLoaded]     = useState(false);

  const { data: feePlans } = useQuery({
    queryKey: ["/api/fee-plans"],
    queryFn: async () => (await fetch("/api/fee-plans")).json() as Promise<FeePlan[]>,
  });

  useQuery({
    queryKey: ["/api/invoices/line-items", invoice.id],
    queryFn: async () => {
      const res = await fetch(`/api/invoices/${invoice.id}/line-items`);
      const items = await res.json() as InvoiceLineItem[];
      const tuition = items.find((li: InvoiceLineItem) => li.lineType === "tuition");
      const others  = items.filter((li: InvoiceLineItem) => li.lineType !== "tuition");
      setTuitionCents(tuition?.amountCents ?? 0);
      setExistingLines(others.map((li: InvoiceLineItem) => ({
        id: li.id,
        description: li.description,
        amountCents: li.amountCents,
        lineType: li.lineType as "fee" | "other",
      })));
      setLinesLoaded(true);
      return items;
    },
  });

  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [onClose]);

  const selectedFees = (feePlans ?? []).filter((f: FeePlan) => addedFeeIds.has(f.id));
  const feeCents     = selectedFees.reduce((s: number, f: FeePlan) => s + f.amountCents, 0);
  const existCents   = existingLines.reduce((s, l) => s + l.amountCents, 0);
  const customCents  = customLines.reduce((s, l) => s + l.amountCents, 0);
  const totalCents   = tuitionCents + existCents + feeCents + customCents;

  const mutation = useMutation({
    mutationFn: async () => {
      const additionalLineItems = [
        ...existingLines.map((l) => ({ description: l.description, amountCents: l.amountCents, lineType: l.lineType })),
        ...selectedFees.map((f: FeePlan) => ({ description: f.name, amountCents: f.amountCents, lineType: "fee" as const })),
        ...customLines.map((l) => ({ description: l.description, amountCents: l.amountCents, lineType: l.lineType })),
      ];
      const res = await fetch(`/api/invoices/${invoice.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dueDate, additionalLineItems }),
      });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    onSuccess: () => { toast({ title: t("billing.toast_invoice_updated") }); onSaved(); },
    onError:   () =>   toast({ title: t("billing.toast_invoice_update_failed"), variant: "destructive" }),
  });

  function handleAddCustom() {
    const amount = parseFloat(customAmount);
    if (!customDesc.trim() || isNaN(amount) || amount <= 0) return;
    setCustomLines((p) => [...p, { id: Date.now(), description: customDesc.trim(), amountCents: Math.round(amount * 100), lineType: "other" }]);
    setCustomDesc(""); setCustomAmount("");
  }

  function toggleFee(id: number) {
    setAddedFeeIds((prev) => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n; });
  }

  return (
    <div className="fixed inset-0 z-30 flex flex-col justify-end">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-background rounded-t-3xl shadow-2xl flex flex-col" style={{ maxHeight: "92dvh" }}>
        <div className="w-10 h-1 bg-border rounded-full mx-auto mt-3 shrink-0" />
        <div className="px-5 pt-3 pb-3 border-b border-border shrink-0">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-foreground" style={{ fontFamily: "Fraunces, serif" }}>{t("billing.edit_invoice")}</h2>
            <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-accent text-muted-foreground">
              <X className="w-4 h-4" />
            </button>
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">{fmtCurrency(invoice.totalCents)} · {t("billing.invoice_due_on", { date: fmtDate(invoice.dueDate) })}</p>
        </div>

        <div className="overflow-y-auto flex-1 px-5 py-4 space-y-5">
          {!linesLoaded ? (
            <div className="space-y-3">
              {[...Array(3)].map((_, i) => <div key={i} className="h-12 bg-muted rounded-2xl animate-pulse" />)}
            </div>
          ) : (
            <>
              <section>
                <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">{t("billing.line_tuition")}</div>
                <div className="bg-primary/5 border border-primary/20 rounded-2xl px-4 py-3 flex items-center justify-between">
                  <span className="text-sm font-medium text-foreground">Tuition</span>
                  <span className="text-sm font-bold text-foreground" style={{ fontFamily: "Fraunces, serif" }}>{fmtCurrency(tuitionCents)}</span>
                </div>
              </section>

              {existingLines.length > 0 && (
                <section>
                  <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">{t("billing.existing_charges")}</div>
                  <div className="space-y-2">
                    {existingLines.map((l) => (
                      <div key={l.id} className="flex items-center justify-between px-4 py-3 bg-card border border-card-border rounded-2xl">
                        <span className="text-sm text-foreground">{l.description}</span>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="text-sm font-semibold text-foreground" style={{ fontFamily: "Fraunces, serif" }}>{fmtCurrency(l.amountCents)}</span>
                          <button onClick={() => setExistingLines((p) => p.filter((x) => x.id !== l.id))} className="text-muted-foreground hover:text-destructive transition-colors">
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              <InvFeePlanToggleList feePlans={feePlans ?? []} addedFeeIds={addedFeeIds} onToggle={toggleFee} />

              <InvCustomLineEditor
                customLines={customLines} onRemove={(id) => setCustomLines((p) => p.filter((x) => x.id !== id))}
                customDesc={customDesc} setCustomDesc={setCustomDesc}
                customAmount={customAmount} setCustomAmount={setCustomAmount}
                onAdd={handleAddCustom}
              />

              <div>
                <label className="block text-xs font-medium text-muted-foreground mb-1.5">{t("billing.due_date")}</label>
                <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className={INV_INPUT_CLS} />
              </div>

              <div className="bg-muted rounded-2xl px-4 py-3 flex items-center justify-between">
                <span className="text-sm font-semibold text-foreground">{t("billing.invoice_total")}</span>
                <span className="text-xl font-bold text-primary" style={{ fontFamily: "Fraunces, serif" }}>{fmtCurrency(totalCents)}</span>
              </div>
            </>
          )}
        </div>

        <div className="px-5 pt-3 pb-5 border-t border-border shrink-0">
          <button onClick={() => mutation.mutate()} disabled={mutation.isPending || !linesLoaded}
            className="w-full py-3 rounded-2xl bg-primary text-primary-foreground font-semibold text-sm hover:bg-primary/90 disabled:opacity-40 transition-colors">
            {mutation.isPending ? t("common.loading") : t("billing.save_changes")}
          </button>
          <div className="pb-safe h-1" />
        </div>
      </div>
    </div>
  );
}
