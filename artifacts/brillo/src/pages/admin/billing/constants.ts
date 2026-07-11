import { BillingPlanCycle } from "@workspace/api-client-react";

export const CYCLES = Object.values(BillingPlanCycle);

export const CYCLE_COLORS: Record<BillingPlanCycle, string> = {
  weekly:       "bg-blue-100 text-blue-700 border-blue-200",
  biweekly:     "bg-violet-100 text-violet-700 border-violet-200",
  monthly:      "bg-emerald-100 text-emerald-700 border-emerald-200",
  every6months: "bg-orange-100 text-orange-700 border-orange-200",
  annually:     "bg-amber-100 text-amber-700 border-amber-200",
};

export const FEE_TYPE_COLORS: Record<string, string> = {
  one_time:  "bg-amber-100 text-amber-700 border-amber-200",
  recurring: "bg-emerald-100 text-emerald-700 border-emerald-200",
};

export const TAB_LABELS = {
  invoices: "billing.invoices_tab",
  plans:    "billing.plans_tab",
  fees:     "billing.fees_tab",
} as const;

export type BillingTab = keyof typeof TAB_LABELS;
