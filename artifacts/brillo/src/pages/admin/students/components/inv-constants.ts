export const INV_CYCLES = ["weekly", "biweekly", "monthly", "every6months", "annually"] as const;
export type InvCycle = typeof INV_CYCLES[number];

export const INV_CYCLE_COLORS: Record<InvCycle, string> = {
  weekly:       "bg-blue-100 text-blue-700 border-blue-200",
  biweekly:     "bg-violet-100 text-violet-700 border-violet-200",
  monthly:      "bg-emerald-100 text-emerald-700 border-emerald-200",
  every6months: "bg-orange-100 text-orange-700 border-orange-200",
  annually:     "bg-amber-100 text-amber-700 border-amber-200",
};

export const INV_INPUT_CLS =
  "w-full bg-muted border border-border rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 placeholder:text-muted-foreground";
