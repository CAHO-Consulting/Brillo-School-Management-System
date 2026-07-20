import type { ReactNode } from "react";
import { Sparkline } from "./Sparkline";

export function StatCard({ icon, label, value, sub, bg, trend, trendColor }: {
  icon: ReactNode;
  label: string;
  value: string;
  sub: string;
  bg: string;
  trend?: number[];
  trendColor?: string;
}) {
  return (
    <div className={`${bg} rounded-2xl p-4 border border-border/30`}>
      <div className="flex items-center gap-2 mb-2">
        {icon}
        <span className="text-xs font-semibold text-muted-foreground">{label}</span>
      </div>
      <div className="flex items-end justify-between gap-2">
        <div>
          <div className="text-2xl font-bold text-foreground" style={{ fontFamily: "Fraunces, serif" }}>{value}</div>
          <div className="text-xs text-muted-foreground mt-0.5">{sub}</div>
        </div>
        {trend && trend.length >= 2 && (
          <div className="shrink-0 pb-0.5">
            <Sparkline data={trend} color={trendColor} />
          </div>
        )}
      </div>
    </div>
  );
}
