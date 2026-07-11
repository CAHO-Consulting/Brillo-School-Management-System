import { useState } from "react";
import { useI18n } from "@/lib/i18n";
import { TAB_LABELS, type BillingTab } from "./constants";
import { InvoicesTab } from "./components/InvoicesTab";
import { PlansTab } from "./components/PlansTab";
import { FeesTab } from "./components/FeesTab";

export default function AdminBilling() {
  const { t } = useI18n();
  const [tab, setTab] = useState<BillingTab>("invoices");

  return (
    <div className="flex-1 overflow-y-auto flex flex-col">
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
