import type { InfantLogLogType } from "@workspace/api-client-react";

export const LOG_TYPE_CONFIG: Record<InfantLogLogType, { icon: string; colorClass: string }> = {
  feeding:      { icon: "🍼", colorClass: "bg-amber-100 border-amber-300" },
  nap:          { icon: "😴", colorClass: "bg-blue-100 border-blue-300" },
  diaper:       { icon: "🧷", colorClass: "bg-rose-100 border-rose-300" },
  health_check: { icon: "🩺", colorClass: "bg-violet-100 border-violet-300" },
};
const DEFAULT_LOG_TYPE_CONFIG = { icon: "📋", colorClass: "bg-muted border-border" };

export function logTypeConfig(type: InfantLogLogType): { icon: string; colorClass: string } {
  return LOG_TYPE_CONFIG[type] ?? DEFAULT_LOG_TYPE_CONFIG;
}
