import { useQuery } from "@tanstack/react-query";
import { fmtCurrency } from "@/lib/fmt";
import { Users, Clock, FileWarning, DollarSign } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import type { DashboardStats } from "@workspace/api-client-react";
import { StatCard } from "./components/StatCard";
import { ClassroomOccupancyList } from "./components/ClassroomOccupancyList";
import { RecentActivityList } from "./components/RecentActivityList";

export default function AdminDashboard() {
  const { t, locale } = useI18n();

  const { data: stats, isLoading } = useQuery({
    queryKey: ["/api/dashboard"],
    queryFn: async () => {
      const res = await fetch("/api/dashboard");
      return res.json() as Promise<DashboardStats>;
    },
    refetchInterval: 30000,
  });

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
          <StatCard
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
          <ClassroomOccupancyList rooms={stats.classroomOccupancy} />
        )}

        {stats?.recentActivity && stats.recentActivity.length > 0 && (
          <RecentActivityList posts={stats.recentActivity} />
        )}
      </div>
    </div>
  );
}
