import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { EmptyState } from "@/components/EmptyState";
import { CheckInCard } from "@/components/parent/CheckInCard";
import { PostCard } from "@/components/parent/PostCard";
import { ChildSelector } from "@/components/parent/ChildSelector";
import { useI18n } from "@/lib/i18n";
import type { Announcement, InfantLog, ActivityPost } from "@workspace/api-client-react";
import { PARENT_ID, type ChildSummary } from "./constants";
import { AnnouncementsSection } from "./components/AnnouncementsSection";
import { InfantLogCard } from "./components/InfantLogCard";

export default function ParentFeed() {
  const { t } = useI18n();

  const { data: children, isLoading: childrenLoading } = useQuery<ChildSummary[]>({
    queryKey: ["/api/parents", PARENT_ID, "students"],
    queryFn: async () => {
      const res = await fetch(`/api/parents/${PARENT_ID}/students`);
      return res.json();
    },
  });

  const [selectedChildId, setSelectedChildId] = useState<number | null>(null);

  const activeChildId = selectedChildId ?? children?.[0]?.id ?? null;
  const activeChild = children?.find(c => c.id === activeChildId);

  const { data: posts, isLoading: postsLoading } = useQuery({
    queryKey: ["/api/activity", activeChildId],
    queryFn: async () => {
      const res = await fetch(`/api/activity?studentId=${activeChildId}`);
      return res.json() as Promise<ActivityPost[]>;
    },
    enabled: activeChildId !== null,
  });

  const { data: infantLogs } = useQuery({
    queryKey: ["/api/infant-logs", activeChildId],
    queryFn: async () => {
      const res = await fetch(`/api/infant-logs/${activeChildId}`);
      return res.json() as Promise<InfantLog[]>;
    },
    enabled: activeChildId !== null,
  });

  const { data: announcements } = useQuery({
    queryKey: ["/api/announcements"],
    queryFn: async () => {
      const res = await fetch(`/api/announcements`);
      return res.json() as Promise<Announcement[]>;
    },
  });

  if (childrenLoading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="text-muted-foreground text-sm">{t("common.loading")}</div>
      </div>
    );
  }

  const multiChild = (children?.length ?? 0) > 1;

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="px-4 md:px-6 py-4 md:py-6 space-y-5 max-w-4xl">

        {multiChild && children && (
          <ChildSelector children={children} activeChildId={activeChildId} onSelect={setSelectedChildId} />
        )}

        {activeChild && (
          <CheckInCard child={activeChild} />
        )}

        {announcements && announcements.length > 0 && (
          <AnnouncementsSection announcements={announcements} />
        )}

        {infantLogs && infantLogs.length > 0 && (
          <section>
            <h2 className="text-xs font-bold text-primary uppercase tracking-wider mb-2">
              {t("home.todays_log", { name: activeChild?.firstName ?? "" })}
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
              {infantLogs.map((log) => (
                <InfantLogCard key={log.id} log={log} />
              ))}
            </div>
          </section>
        )}

        <section>
          <h2 className="text-xs font-bold text-primary uppercase tracking-wider mb-2">{t("home.activity")}</h2>
          {postsLoading ? (
            <div className="text-sm text-muted-foreground">{t("common.loading")}</div>
          ) : posts && posts.length > 0 ? (
            <div className="space-y-3">
              {posts.map((post, i) => (
                <PostCard key={post.id} post={post} colorIndex={i} />
              ))}
            </div>
          ) : (
            <EmptyState type="activity" message={t("home.no_activity")} />
          )}
        </section>
      </div>
    </div>
  );
}
