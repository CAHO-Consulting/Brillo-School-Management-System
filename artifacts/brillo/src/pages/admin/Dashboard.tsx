import { useQuery } from "@tanstack/react-query";
import { fmtCurrency, fmtTimestampFull } from "@/lib/fmt";
import { Users, Clock, FileWarning, DollarSign, BookOpen } from "lucide-react";

export default function AdminDashboard() {
  const { data: stats, isLoading } = useQuery({
    queryKey: ["/api/dashboard"],
    queryFn: async () => {
      const res = await fetch("/api/dashboard");
      return res.json() as Promise<any>;
    },
    refetchInterval: 30000,
  });

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="px-4 md:px-6 py-4 md:py-6 space-y-4 md:space-y-6 max-w-6xl">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-semibold text-foreground" style={{ fontFamily: "Fraunces, serif" }}>
            Today's Overview
          </h1>
          <div className="text-xs text-muted-foreground">{new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}</div>
        </div>

        {/* Key Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <StatCard
            icon={<Users className="w-5 h-5 text-secondary" />}
            label="Checked In"
            value={isLoading ? "—" : String(stats?.totalCheckedIn ?? 0)}
            sub="students present"
            bg="bg-secondary/20"
          />
          <StatCard
            icon={<Clock className="w-5 h-5 text-primary" />}
            label="Staff Clocked In"
            value={isLoading ? "—" : String(stats?.staffClockedIn ?? 0)}
            sub="staff on site"
            bg="bg-primary/20"
          />
          <StatCard
            icon={<DollarSign className="w-5 h-5 text-amber-600" />}
            label="Unpaid Invoices"
            value={isLoading ? "—" : fmtCurrency(stats?.unpaidInvoicesTotalCents ?? 0)}
            sub={`${stats?.unpaidInvoicesCount ?? 0} invoice(s)`}
            bg="bg-amber-100"
          />
          <StatCard
            icon={<FileWarning className="w-5 h-5 text-destructive" />}
            label="Expiring Docs"
            value={isLoading ? "—" : String(stats?.pendingDocumentExpirations ?? 0)}
            sub="in next 30 days"
            bg="bg-destructive/20"
          />
        </div>

        {/* Classroom Occupancy */}
        {stats?.classroomOccupancy && (
          <section>
            <h2 className="text-xs font-bold text-primary uppercase tracking-wider mb-3">Classroom Occupancy</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {stats.classroomOccupancy.map((room: any) => (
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

        {/* Recent Activity */}
        {stats?.recentActivity && stats.recentActivity.length > 0 && (
          <section>
            <h2 className="text-xs font-bold text-primary uppercase tracking-wider mb-3">Recent Activity</h2>
            <div className="space-y-2">
              {stats.recentActivity.slice(0, 3).map((post: any) => (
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
