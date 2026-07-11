import { fmtCurrency } from "@/lib/fmt";
import { useI18n } from "@/lib/i18n";
import { Trash2 } from "lucide-react";
import type { InvCustomLine } from "../types";
import { INV_INPUT_CLS } from "./inv-constants";

export function InvCustomLineEditor({ customLines, onRemove, customDesc, setCustomDesc, customAmount, setCustomAmount, onAdd }: {
  customLines: InvCustomLine[];
  onRemove: (id: number) => void;
  customDesc: string;
  setCustomDesc: (v: string) => void;
  customAmount: string;
  setCustomAmount: (v: string) => void;
  onAdd: () => void;
}) {
  const { t } = useI18n();

  return (
    <section>
      <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">{t("billing.line_custom_charge")}</div>
      {customLines.length > 0 && (
        <div className="space-y-2 mb-2">
          {customLines.map((l) => (
            <div key={l.id} className="flex items-center justify-between px-4 py-3 bg-card border border-card-border rounded-2xl">
              <span className="text-sm text-foreground">{l.description}</span>
              <div className="flex items-center gap-2 shrink-0">
                <span className="text-sm font-semibold text-foreground" style={{ fontFamily: "Fraunces, serif" }}>{fmtCurrency(l.amountCents)}</span>
                <button onClick={() => onRemove(l.id)} className="text-muted-foreground hover:text-destructive transition-colors">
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
          className={`${INV_INPUT_CLS} flex-1`}
          onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); onAdd(); } }}
        />
        <div className="relative w-24 shrink-0">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">$</span>
          <input
            type="number" min="0" step="0.01"
            value={customAmount}
            onChange={(e) => setCustomAmount(e.target.value)}
            placeholder="0.00"
            className={`${INV_INPUT_CLS} pl-6 pr-2`}
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); onAdd(); } }}
          />
        </div>
        <button type="button" onClick={onAdd} className="shrink-0 px-3 py-2 rounded-xl bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 transition-colors">
          {t("billing.custom_add_btn")}
        </button>
      </div>
    </section>
  );
}
