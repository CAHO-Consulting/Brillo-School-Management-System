import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { fmtTimestamp, fmtTimestampFull } from "@/lib/fmt";
import { StatusBadge } from "@/components/StatusBadge";
import { toast } from "@/hooks/use-toast";
import { Clock, LogIn, LogOut } from "lucide-react";
import { useRole } from "@/lib/role";

const STAFF_IDS: Record<string, number> = { teacher: 1, elevated_teacher: 3 };

function msToHours(ms: number): string {
  const h = Math.floor(ms / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  return `${h}h ${m.toString().padStart(2, "0")}m`;
}

export default function TeacherClock() {
  const { role } = useRole();
  const staffId = STAFF_IDS[role] ?? 7;
  const qc = useQueryClient();

  const today = new Date().toISOString().slice(0, 10);

  const { data: records, isLoading } = useQuery({
    queryKey: ["/api/staff/clock-records", staffId],
    queryFn: async () => {
      const res = await fetch(`/api/staff/${staffId}/clock-records?startDate=${today}&endDate=${today}`);
      return res.json() as Promise<any[]>;
    },
    refetchInterval: 30000,
  });

  const { data: hours } = useQuery({
    queryKey: ["/api/staff/hours", staffId],
    queryFn: async () => {
      const start = new Date();
      start.setDate(start.getDate() - start.getDay());
      const end = new Date(start);
      end.setDate(start.getDate() + 6);
      const res = await fetch(
        `/api/staff/${staffId}/hours-summary?startDate=${start.toISOString().slice(0, 10)}&endDate=${end.toISOString().slice(0, 10)}`
      );
      return res.json() as Promise<{ totalMinutes: number }>;
    },
  });

  const clockIn = useMutation({
    mutationFn: async () => {
      const res = await fetch(`/api/staff/${staffId}/clock-in`, { method: "POST" });
      if (!res.ok) throw new Error("Clock-in failed");
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["/api/staff/clock-records", staffId] });
      toast({ title: "Clocked in successfully" });
    },
    onError: () => toast({ title: "Clock-in failed", variant: "destructive" }),
  });

  const clockOut = useMutation({
    mutationFn: async () => {
      const res = await fetch(`/api/staff/${staffId}/clock-out`, { method: "POST" });
      if (!res.ok) throw new Error("Clock-out failed");
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["/api/staff/clock-records", staffId] });
      toast({ title: "Clocked out successfully" });
    },
    onError: () => toast({ title: "Clock-out failed", variant: "destructive" }),
  });

  const activeRecord = records?.find((r: any) => r.clockIn && !r.clockOut);
  const isClockedIn = !!activeRecord;

  let elapsedMs = 0;
  if (activeRecord?.clockIn) {
    elapsedMs = new Date().getTime() - new Date(activeRecord.clockIn).getTime();
  }

  const weekMinutes = hours?.totalMinutes ?? 0;

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="px-4 md:px-6 py-4 md:py-6 max-w-4xl">
        {/* Clock status card */}
        <div className={`rounded-2xl p-6 mb-4 text-center ${isClockedIn ? "bg-secondary/15" : "bg-muted"}`}>
          <div className={`text-4xl font-bold mb-1 ${isClockedIn ? "text-secondary" : "text-muted-foreground"}`}
            style={{ fontFamily: "Fraunces, serif" }}>
            {isClockedIn ? msToHours(elapsedMs) : "--:--"}
          </div>
          <div className={`text-sm font-medium ${isClockedIn ? "text-secondary" : "text-muted-foreground"}`}>
            {isClockedIn ? `Clocked in at ${fmtTimestamp(activeRecord.clockIn)}` : "Not clocked in"}
          </div>

          <div className="mt-4">
            {!isClockedIn ? (
              <button
                onClick={() => clockIn.mutate()}
                disabled={clockIn.isPending}
                className="flex items-center gap-2 mx-auto px-6 py-3 bg-secondary text-secondary-foreground rounded-2xl font-semibold text-sm disabled:opacity-50"
              >
                <LogIn className="w-5 h-5" />
                Clock In
              </button>
            ) : (
              <button
                onClick={() => clockOut.mutate()}
                disabled={clockOut.isPending}
                className="flex items-center gap-2 mx-auto px-6 py-3 bg-foreground text-background rounded-2xl font-semibold text-sm disabled:opacity-50"
              >
                <LogOut className="w-5 h-5" />
                Clock Out
              </button>
            )}
          </div>
        </div>

        {/* Week summary */}
        <div className="bg-card border border-card-border rounded-2xl p-4 mb-4">
          <div className="text-xs font-bold text-primary uppercase tracking-wider mb-1">This Week</div>
          <div className="text-2xl font-bold text-foreground" style={{ fontFamily: "Fraunces, serif" }}>
            {Math.floor(weekMinutes / 60)}h {weekMinutes % 60}m
          </div>
        </div>

        {/* Today's records */}
        {records && records.length > 0 && (
          <>
            <h2 className="text-xs font-bold text-primary uppercase tracking-wider mb-3">Today's Records</h2>
            <div className="space-y-2">
              {records.map((r: any, i: number) => (
                <div key={r.id} className="bg-card border border-card-border rounded-2xl p-4 shadow-xs">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-sm font-semibold text-foreground">
                        {fmtTimestamp(r.clockIn)}
                        {r.clockOut && ` — ${fmtTimestamp(r.clockOut)}`}
                      </div>
                      <div className="text-xs text-muted-foreground mt-0.5">
                        {r.clockOut ? msToHours(new Date(r.clockOut).getTime() - new Date(r.clockIn).getTime()) : "In progress"}
                      </div>
                    </div>
                    <StatusBadge status={r.clockOut ? "clocked_out" : "clocked_in"} />
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
