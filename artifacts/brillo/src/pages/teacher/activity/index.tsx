import { useQuery } from "@tanstack/react-query";
import { useRole } from "@/lib/role";
import { useI18n } from "@/lib/i18n";
import { EmptyState } from "@/components/EmptyState";
import type { StaffMember, ActivityPost, ClockRecord } from "@workspace/api-client-react";
import { CLASSROOM_IDS, STAFF_IDS } from "./constants";
import { TeacherProfileCard } from "./components/TeacherProfileCard";
import { PostCard } from "./components/PostCard";
import { HoursSection } from "./components/HoursSection";

export default function TeacherActivity() {
  const { role } = useRole();
  const { t }    = useI18n();
  const classroomId = CLASSROOM_IDS[role] ?? 1;
  const staffId     = STAFF_IDS[role] ?? 1;
  const today       = new Date().toISOString().slice(0, 10);

  const { data: staffList } = useQuery({
    queryKey: ["/api/staff"],
    queryFn: async () => (await fetch("/api/staff")).json() as Promise<StaffMember[]>,
    staleTime: 60000,
  });
  const staffProfile = staffList?.find((s: StaffMember) => s.id === staffId) ?? null;

  const { data: posts, isLoading } = useQuery({
    queryKey: ["/api/activity/classroom", classroomId],
    queryFn: async () => (await fetch(`/api/activity/classroom/${classroomId}`)).json() as Promise<ActivityPost[]>,
  });

  const { data: clockRecords } = useQuery({
    queryKey: ["/api/staff/clock-records", staffId, today],
    queryFn: async () => (await fetch(`/api/staff/${staffId}/clock-records?startDate=${today}&endDate=${today}`)).json() as Promise<ClockRecord[]>,
    refetchInterval: 30000,
  });

  const { data: hoursData } = useQuery({
    queryKey: ["/api/staff/hours", staffId],
    queryFn: async () => (await fetch(`/api/staff/${staffId}/hours`)).json() as Promise<{
      currentWeekHours: number;
      dailyBreakdown: { date: string; hours: number }[];
      previousWeeks: { weekStart: string; totalHours: number }[];
    }>,
  });

  const weekHours = hoursData?.currentWeekHours ?? 0;
  const weekH     = Math.floor(weekHours);
  const weekM     = Math.round((weekHours - weekH) * 60);

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="px-4 md:px-6 py-4 md:py-6 max-w-4xl space-y-6">
        {staffProfile && <TeacherProfileCard staff={staffProfile} />}

        <div>
          <h2 className="text-xs font-bold text-primary uppercase tracking-wider mb-4">{t("activity.title")}</h2>
          {isLoading ? (
            <div className="space-y-3">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="bg-card border border-card-border rounded-2xl p-4 animate-pulse h-24" />
              ))}
            </div>
          ) : posts && posts.length > 0 ? (
            <div className="space-y-3">
              {posts.map((p: ActivityPost, i: number) => (
                <PostCard key={p.id} post={p} colorIndex={i} />
              ))}
            </div>
          ) : (
            <EmptyState type="activity" message={t("activity.no_posts")} />
          )}
        </div>

        <div>
          <h2 className="text-xs font-bold text-primary uppercase tracking-wider mb-3">{t("profile.your_hours")}</h2>
          <HoursSection
            weekH={weekH}
            weekM={weekM}
            dailyBreakdown={hoursData?.dailyBreakdown ?? []}
            previousWeeks={hoursData?.previousWeeks ?? []}
            clockRecords={clockRecords ?? []}
          />
        </div>
      </div>
    </div>
  );
}
