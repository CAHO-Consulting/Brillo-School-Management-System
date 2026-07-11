import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { today } from "@/lib/fmt";
import { useI18n } from "@/lib/i18n";
import { toast } from "@/hooks/use-toast";
import { ChevronRight } from "lucide-react";
import type { BillingPlan, FeePlan } from "@workspace/api-client-react";
import type { InvCustomLine } from "../types";
import { InvSheetWrap } from "./InvSheetWrap";
import { InvStepPlan } from "./InvStepPlan";
import { InvStepLineItems } from "./InvStepLineItems";
import { InvStepReview } from "./InvStepReview";

export function StudentGenInvoiceSheet({ studentId, onClose, onCreated }: {
  studentId: number;
  onClose: () => void;
  onCreated: () => void;
}) {
  const { t } = useI18n();
  const TOTAL = 3;
  const [step, setStep] = useState(1);
  const [selectedPlan,  setSelectedPlan]  = useState<BillingPlan | null>(null);
  const [addedFeeIds,   setAddedFeeIds]   = useState<Set<number>>(new Set());
  const [customLines,   setCustomLines]   = useState<InvCustomLine[]>([]);
  const [customDesc,    setCustomDesc]    = useState("");
  const [customAmount,  setCustomAmount]  = useState("");
  const [dueDate,       setDueDate]       = useState(today());

  const { data: plans }    = useQuery({ queryKey: ["/api/billing-plans"], queryFn: async () => (await fetch("/api/billing-plans")).json() as Promise<BillingPlan[]> });
  const { data: feePlans } = useQuery({ queryKey: ["/api/fee-plans"],     queryFn: async () => (await fetch("/api/fee-plans")).json()     as Promise<FeePlan[]> });

  const selectedFees = (feePlans ?? []).filter((f: FeePlan) => addedFeeIds.has(f.id));
  const tuitionCents = selectedPlan?.rateCents ?? 0;
  const feeCents     = selectedFees.reduce((s: number, f: FeePlan) => s + f.amountCents, 0);
  const customCents  = customLines.reduce((s, l) => s + l.amountCents, 0);
  const totalCents   = tuitionCents + feeCents + customCents;

  const mutation = useMutation({
    mutationFn: async () => {
      const additionalLineItems = [
        ...selectedFees.map((f: FeePlan) => ({ description: f.name, amountCents: f.amountCents, lineType: "fee" as const })),
        ...customLines.map((l) => ({ description: l.description, amountCents: l.amountCents, lineType: "other" as const })),
      ];
      const res = await fetch("/api/invoices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ studentId, billingPlanId: selectedPlan!.id, dueDate, additionalLineItems }),
      });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    onSuccess: () => { toast({ title: t("billing.toast_invoice_created") }); onCreated(); },
    onError:   () =>   toast({ title: t("billing.toast_invoice_failed"), variant: "destructive" }),
  });

  function handleAddCustom() {
    const amount = parseFloat(customAmount);
    if (!customDesc.trim() || isNaN(amount) || amount <= 0) return;
    setCustomLines((p) => [...p, { id: Date.now(), description: customDesc.trim(), amountCents: Math.round(amount * 100), lineType: "other" }]);
    setCustomDesc(""); setCustomAmount("");
  }

  const canNext = step === 1 ? !!selectedPlan : step === 2 ? !!dueDate : false;
  const STEP_SUBTITLES = [t("billing.step_plan"), t("billing.step_line_items"), t("billing.step_review")];

  return (
    <InvSheetWrap
      title={t("billing.generate_invoice")}
      subtitle={STEP_SUBTITLES[step - 1]}
      step={step}
      totalSteps={TOTAL}
      onBack={step > 1 ? () => setStep((s) => s - 1) : undefined}
      onClose={onClose}
      footer={
        step < TOTAL ? (
          <button onClick={() => setStep((s) => s + 1)} disabled={!canNext}
            className="w-full py-3 rounded-2xl bg-primary text-primary-foreground font-semibold text-sm hover:bg-primary/90 disabled:opacity-40 transition-colors flex items-center justify-center gap-2">
            {t("billing.next")} <ChevronRight className="w-4 h-4" />
          </button>
        ) : (
          <button onClick={() => mutation.mutate()} disabled={mutation.isPending || !dueDate}
            className="w-full py-3 rounded-2xl bg-primary text-primary-foreground font-semibold text-sm hover:bg-primary/90 disabled:opacity-40 transition-colors">
            {mutation.isPending ? t("common.loading") : t("billing.generate_btn")}
          </button>
        )
      }
    >
      {step === 1 && (
        <InvStepPlan plans={plans ?? []} selected={selectedPlan} onSelect={(p) => { setSelectedPlan(p); setStep(2); }} />
      )}
      {step === 2 && (
        <InvStepLineItems
          tuitionPlan={selectedPlan} feePlans={feePlans ?? []}
          addedFeeIds={addedFeeIds} onToggleFee={(id) => setAddedFeeIds((prev) => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n; })}
          customLines={customLines} onRemoveCustom={(id) => setCustomLines((p) => p.filter((l) => l.id !== id))}
          customDesc={customDesc} setCustomDesc={setCustomDesc}
          customAmount={customAmount} setCustomAmount={setCustomAmount}
          onAddCustom={handleAddCustom}
          dueDate={dueDate} setDueDate={setDueDate} totalCents={totalCents}
        />
      )}
      {step === 3 && (
        <InvStepReview tuitionPlan={selectedPlan} selectedFees={selectedFees} customLines={customLines} dueDate={dueDate} totalCents={totalCents} />
      )}
    </InvSheetWrap>
  );
}
