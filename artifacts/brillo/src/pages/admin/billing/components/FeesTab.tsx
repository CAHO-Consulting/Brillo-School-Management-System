import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { fmtCurrency } from "@/lib/fmt";
import { useI18n } from "@/lib/i18n";
import { Plus } from "lucide-react";
import type { FeePlan, FeePlanFeeType } from "@workspace/api-client-react";
import { FEE_TYPE_COLORS } from "../constants";
import { NewFeeSheet } from "./NewFeeSheet";

function FeeCard({ fee }: { fee: FeePlan }) {
  const { t } = useI18n();
  const colorCls = FEE_TYPE_COLORS[fee.feeType] ?? "bg-muted text-muted-foreground border-border";
  const cycle = fee.recurrenceCycle ? (t(`billing.cycle.${fee.recurrenceCycle}` as any) ?? fee.recurrenceCycle) : null;

  function feeTypeLabel(feeType: FeePlanFeeType) {
    return t(`billing.fee_type.${feeType}` as any) ?? feeType;
  }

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

export function FeesTab() {
  const { t } = useI18n();
  const [showForm, setShowForm] = useState(false);

  const { data: fees, isLoading } = useQuery({
    queryKey: ["/api/fee-plans"],
    queryFn: async () => {
      const res = await fetch("/api/fee-plans");
      return res.json() as Promise<FeePlan[]>;
    },
  });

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
            {fees.map((fee) => (
              <FeeCard key={fee.id} fee={fee} />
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
