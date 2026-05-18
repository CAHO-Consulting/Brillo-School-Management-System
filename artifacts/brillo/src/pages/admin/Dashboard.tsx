import { useQuery } from "@tanstack/react-query";
import { fmtCurrency, fmtTimestampFull } from "@/lib/fmt";
import { Users, Clock, FileWarning, DollarSign, BookOpen } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import type { DashboardStats, DashboardStatsClassroomOccupancyItem, ActivityPost } from "@workspace/api-client-react";

type DashboardResponse = DashboardStats & { checkinTrend: { day: string; count: number }[] };

/* ── tiny pure-SVG sparkline ─────────────────────────────────────── */

function Sparkline({ data, color = "hsl(16 80% 46%)" }: { data: number[]; color?: string }) {
  if (!data || data.length < 2) return null;

  const W = 80;
  const H = 32;
  const pad = 2;

  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;

  const pts = data.map((v, i) => {
    const x = pad + (i / (data.length - 1)) * (W - pad * 2);
    const y = H - pad - ((v - min) / range) * (H - pad * 2);
    return [x, y] as [number, number];
  });

  // smooth path via cubic bezier
  const path = pts.reduce((acc, [x, y], i) => {
    if (i === 0) return `M ${x} ${y}`;
    const [px, py] = pts[i - 1];
    const cx = (px + x) / 2;
    return `${acc} C ${cx} ${py}, ${cx} ${y}, ${x} ${y}`;
  }, "");

  const fillPath = `${path} L ${pts[pts.length - 1][0]} ${H} L ${pts[0][0]} ${H} Z`;

  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} className="overflow-visible">
      <defs>
        <linearGradient id="sg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.25" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={fillPath} fill="url(#sg)" />
      <path d={path} fill="none" stroke={color} strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
      {/* today dot */}
      <circle
        cx={pts[pts.length - 1][0]}
        cy={pts[pts.length - 1][1]}
        r="2.5"
        fill={color}
      />
    </svg>
  );
}

/* ── dashboard ──────────────────────────────────────────────────── */

export default function AdminDashboard() {
  const { t, lang } = useI18n();

  const { data: stats, isLoading } = useQuery({
    queryKey: ["/api/dashboard"],
    queryFn: async () => {
      const res = await fetch("/api/dashboard");
      return res.json() as Promise<DashboardResponse>;
    },
    refetchInterval: 30000,
  });

  const locale = lang === "es" ? "es-MX" : "en-US";
  const trendCounts: number[] = (stats?.checkinTrend ?? []).map((d) => d.count);

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="px-4 md:px-6 py-4 md:py-6 space-y-4 md:space-y-6 max-w-6xl">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-semibold text-foreground" style={{ fontFamily: "Fraunces, serif" }}>
            {t("dashboard.title")}
          </h1>
          <div className="text-xs text-muted-foreground">
            {new Date().toLocaleDateString(locale, { weekday: "long", month: "long", day: "numeric" })}
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {/* Checked-in — sparkline card */}
          <SparklineStatCard
            icon={<Users className="w-5 h-5 text-secondary" />}
            label={t("dashboard.checked_in")}
            value={isLoading ? "—" : String(stats?.totalCheckedIn ?? 0)}
            sub={t("dashboard.students_present")}
            bg="bg-secondary/20"
            trend={trendCounts}
            trendColor="hsl(152 45% 40%)"
          />
          <StatCard
            icon={<Clock className="w-5 h-5 text-primary" />}
            label={t("dashboard.staff_clocked_in")}
            value={isLoading ? "—" : String(stats?.staffClockedIn ?? 0)}
            sub={t("dashboard.staff_on_site")}
            bg="bg-primary/20"
          />
          <StatCard
            icon={<DollarSign className="w-5 h-5 text-amber-600" />}
            label={t("dashboard.unpaid_invoices")}
            value={isLoading ? "—" : fmtCurrency(stats?.unpaidInvoicesTotalCents ?? 0)}
            sub={
              (stats?.unpaidInvoicesCount ?? 0) === 1
                ? t("dashboard.invoice_count_one")
                : t("dashboard.invoice_count_many", { count: stats?.unpaidInvoicesCount ?? 0 })
            }
            bg="bg-amber-100"
          />
          <StatCard
            icon={<FileWarning className="w-5 h-5 text-destructive" />}
            label={t("dashboard.expiring_docs")}
            value={isLoading ? "—" : String(stats?.pendingDocumentExpirations ?? 0)}
            sub={t("dashboard.in_next_30")}
            bg="bg-destructive/20"
          />
        </div>

        {stats?.classroomOccupancy && (
          <section>
            <h2 className="text-xs font-bold text-primary uppercase tracking-wider mb-3">{t("dashboard.classroom_occupancy")}</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {stats.classroomOccupancy.map((room: DashboardStatsClassroomOccupancyItem) => (
                <div key={room.classroomId} className="bg-card border border-card-border rounded-2xl px-4 py-3 shadow-xs">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-semibold text-foreground">{room.classroomName}</span>
                    <span className="text-sm text-muted-foreground">{room.checkedIn}/{room.capacity}</span>
                  </div>
                  <div className="w-full bg-muted rounded-full h-1.5 overflow-hidden">
                    <div
                      className="h-full bg-secondary rounded-full transition-all"
                      style={{ width: `${Math.min(100, (room.checkedIn / room.capacity) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {stats?.recentActivity && stats.recentActivity.length > 0 && (
          <section>
            <h2 className="text-xs font-bold text-primary uppercase tracking-wider mb-3">{t("dashboard.recent_activity")}</h2>
            <div className="space-y-2">
              {stats.recentActivity.slice(0, 3).map((post: ActivityPost) => (
                <div key={post.id} className="bg-card border border-card-border rounded-2xl p-4 shadow-xs">
                  <div className="flex items-start gap-2">
                    <BookOpen className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-foreground">{post.staffName}</span>
                        <span className="text-xs text-muted-foreground">{fmtTimestampFull(post.createdAt)}</span>
                      </div>
                      <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{post.content}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}

/* ── plain stat card ─────────────────────────────────────────────── */

function StatCard({ icon, label, value, sub, bg }: {
  icon: React.ReactNode; label: string; value: string; sub: string; bg: string;
}) {
  return (
    <div className={`${bg} rounded-2xl p-4 border border-border/30`}>
      <div className="flex items-center gap-2 mb-2">
        {icon}
        <span className="text-xs font-semibold text-muted-foreground">{label}</span>
      </div>
      <div className="text-2xl font-bold text-foreground" style={{ fontFamily: "Fraunces, serif" }}>{value}</div>
      <div className="text-xs text-muted-foreground mt-0.5">{sub}</div>
    </div>
  );
}

/* ── sparkline stat card ─────────────────────────────────────────── */

function SparklineStatCard({ icon, label, value, sub, bg, trend, trendColor }: {
  icon: React.ReactNode;
  label: string;
  value: string;
  sub: string;
  bg: string;
  trend: number[];
  trendColor: string;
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
        {trend.length >= 2 && (
          <div className="shrink-0 pb-0.5">
            <Sparkline data={trend} color={trendColor} />
          </div>
        )}
      </div>
    </div>
  );
}
