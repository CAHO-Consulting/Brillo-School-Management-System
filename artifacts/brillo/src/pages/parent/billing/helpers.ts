import { BookOpen, Tag, Receipt, type LucideIcon } from "lucide-react";
import type { InvoiceLineItemLineType } from "@workspace/api-client-react";

const CYCLE_LABEL_KEYS: Record<string, string> = {
  monthly: "billing.plan_cycle_monthly",
  weekly: "billing.plan_cycle_weekly",
  annually: "billing.plan_cycle_annually",
};

export function cycleLabel(cycle: string, t: (key: string) => string): string {
  const key = CYCLE_LABEL_KEYS[cycle];
  return key ? t(key) : `/${cycle}`;
}

const LINE_TYPE_CONFIG: Record<InvoiceLineItemLineType, { icon: LucideIcon; colorClass: string; labelKey: string }> = {
  tuition: { icon: BookOpen, colorClass: "text-primary", labelKey: "billing.invoice_line_tuition" },
  fee: { icon: Tag, colorClass: "text-amber-600", labelKey: "billing.invoice_line_fee" },
  adjustment: { icon: Receipt, colorClass: "text-muted-foreground", labelKey: "billing.invoice_line_other" },
};
const DEFAULT_LINE_TYPE_CONFIG = { icon: Receipt, colorClass: "text-muted-foreground", labelKey: "billing.invoice_line_other" };

export function lineTypeConfig(type: InvoiceLineItemLineType): { icon: LucideIcon; colorClass: string; labelKey: string } {
  return LINE_TYPE_CONFIG[type] ?? DEFAULT_LINE_TYPE_CONFIG;
}
