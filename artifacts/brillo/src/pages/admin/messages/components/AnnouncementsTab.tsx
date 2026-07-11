import { useQuery } from "@tanstack/react-query";
import { fmtTimestamp } from "@/lib/fmt";
import { EmptyState } from "@/components/EmptyState";
import { useI18n } from "@/lib/i18n";
import type { Classroom, Announcement } from "@workspace/api-client-react";
import { targetLabel, targetColor } from "../helpers";

export function AnnouncementsTab() {
  const { t } = useI18n();

  const { data: classrooms } = useQuery({
    queryKey: ["/api/classrooms"],
    queryFn: async () => {
      const res = await fetch("/api/classrooms");
      return res.json() as Promise<Classroom[]>;
    },
  });

  const { data: announcements, isLoading } = useQuery({
    queryKey: ["/api/announcements"],
    queryFn: async () => {
      const res = await fetch("/api/announcements");
      return res.json() as Promise<Announcement[]>;
    },
    refetchInterval: 30_000,
  });

  if (isLoading) {
    return (
      <div className="space-y-3">
        {[...Array(3)].map((_, i) => <div key={i} className="bg-card border border-card-border rounded-2xl p-4 animate-pulse h-20" />)}
      </div>
    );
  }

  if (!announcements || announcements.length === 0) {
    return <EmptyState type="messages" message={t("messages.no_messages")} />;
  }

  return (
    <div className="space-y-3">
      {announcements.map((ann) => {
        const label = targetLabel(ann.target, ann.classroomId ?? null, classrooms ?? [], t);
        const color = targetColor(ann.target);
        return (
          <div key={ann.id} className="bg-card border border-card-border rounded-2xl p-4 shadow-xs">
            <div className="flex items-start justify-between gap-3 mb-2">
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${color}`}>{label}</span>
              <span className="text-xs text-muted-foreground shrink-0">{fmtTimestamp(ann.sentAt)}</span>
            </div>
            <p className="text-sm text-foreground leading-relaxed">{ann.content}</p>
            <div className="mt-2 text-[11px] text-muted-foreground">{ann.staffName}</div>
          </div>
        );
      })}
    </div>
  );
}
