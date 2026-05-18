import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { fmtTimestampFull } from "@/lib/fmt";
import { Avatar } from "@/components/Avatar";
import { EmptyState } from "@/components/EmptyState";
import { CheckInCard } from "@/components/parent/CheckInCard";
import { useI18n } from "@/lib/i18n";
import type { Announcement, InfantLog, ActivityPost } from "@workspace/api-client-react";

// Fields returned by API but not yet documented in the OpenAPI spec
type InfantLogView = InfantLog & { feedAmount?: number | null; mood?: string | null; napDuration?: number | null };
type ActivityPostView = ActivityPost & { studentCount?: number | null };

const PARENT_ID = 1;

interface ChildSummary {
  id: number;
  firstName: string;
  lastName: string;
  classroomName: string;
  ageMonths: number;
}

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
      return res.json() as Promise<ActivityPostView[]>;
    },
    enabled: activeChildId !== null,
  });

  const { data: infantLogs } = useQuery({
    queryKey: ["/api/infant-logs", activeChildId],
    queryFn: async () => {
      const res = await fetch(`/api/infant-logs/${activeChildId}`);
      return res.json() as Promise<InfantLogView[]>;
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
          <section>
            <div className="flex gap-2 flex-wrap">
              {children.map((child) => {
                const isActive = child.id === activeChildId;
                return (
                  <button
                    key={child.id}
                    onClick={() => setSelectedChildId(child.id)}
                    className={[
                      "inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold border transition-all",
                      isActive
                        ? "bg-primary text-white border-primary shadow-sm"
                        : "bg-card text-foreground border-border hover:border-primary/50 hover:bg-primary/5",
                    ].join(" ")}
                  >
                    <span
                      className={[
                        "inline-flex items-center justify-center w-5 h-5 rounded-full text-[10px] font-bold",
                        isActive ? "bg-white/25 text-white" : "bg-primary/15 text-primary",
                      ].join(" ")}
                    >
                      {child.firstName[0]}
                    </span>
                    {child.firstName}
                    <span className={["text-xs font-normal", isActive ? "text-white/75" : "text-muted-foreground"].join(" ")}>
                      {child.classroomName}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {activeChild && (
          <CheckInCard child={activeChild} />
        )}

        {announcements && announcements.length > 0 && (
          <section>
            <h2 className="text-xs font-bold text-primary uppercase tracking-wider mb-2">{t("home.announcements")}</h2>
            <div className="space-y-2">
              {announcements.map((ann: Announcement) => (
                <div key={ann.id} className="bg-primary/15 border border-primary/30 rounded-2xl p-4">
                  <div className="flex items-start gap-2">
                    <div className="mt-1.5 w-2 h-2 rounded-full bg-primary shrink-0" />
                    <div>
                      <p className="text-sm text-foreground leading-relaxed">{ann.content}</p>
                      <p className="text-xs text-muted-foreground mt-1.5">
                        {ann.staffName && <span className="font-medium text-foreground/70">{ann.staffName}</span>}
                        {ann.staffName && " · "}
                        {fmtTimestampFull(ann.sentAt)}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {infantLogs && infantLogs.length > 0 && (
          <section>
            <h2 className="text-xs font-bold text-primary uppercase tracking-wider mb-2">
              {t("home.todays_log", { name: activeChild?.firstName ?? "" })}
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
              {infantLogs.map((log: InfantLogView) => (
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
              {posts.map((post: ActivityPostView, i: number) => (
                <ActivityCard key={post.id} post={post} colorIndex={i} />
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

function InfantLogCard({ log }: { log: InfantLogView }) {
  const { t } = useI18n();
  const typeConfig: Record<string, { icon: string; color: string }> = {
    feeding:      { icon: "🍼", color: "bg-amber-100 border-amber-300" },
    nap:          { icon: "😴", color: "bg-blue-100 border-blue-300" },
    diaper:       { icon: "🧷", color: "bg-rose-100 border-rose-300" },
    mood:         { icon: "😊", color: "bg-emerald-100 border-emerald-300" },
    milestone:    { icon: "🌟", color: "bg-primary/20 border-primary/40" },
    health_check: { icon: "🩺", color: "bg-violet-100 border-violet-300" },
  };
  const cfg = typeConfig[log.logType] ?? { icon: "📋", color: "bg-muted border-border" };
  const label = t(`log.${log.logType}`);
  return (
    <div className={`border rounded-2xl p-3 ${cfg.color}`}>
      <div className="text-lg mb-1">{cfg.icon}</div>
      <div className="text-xs font-bold text-foreground">{label}</div>
      {log.feedAmount && <div className="text-xs text-muted-foreground">{log.feedAmount}oz</div>}
      {log.mood && <div className="text-xs text-muted-foreground capitalize">{log.mood}</div>}
      {log.napDuration && <div className="text-xs text-muted-foreground">{log.napDuration} min</div>}
      <div className="text-xs text-muted-foreground mt-1">{fmtTimestampFull(log.loggedAt)}</div>
    </div>
  );
}

function ActivityCard({ post, colorIndex }: { post: ActivityPostView; colorIndex: number }) {
  const { t } = useI18n();
  const parts = (post.staffName as string)?.split(" ") ?? ["?", "?"];
  return (
    <div className="bg-card border border-card-border rounded-2xl p-4 shadow-sm">
      <div className="flex items-start gap-3">
        <Avatar firstName={parts[0]} lastName={parts[1] ?? "?"} colorIndex={colorIndex} />
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-bold text-foreground">{post.staffName}</span>
            <span className="text-xs text-muted-foreground shrink-0">{fmtTimestampFull(post.createdAt)}</span>
          </div>
          <p className="text-sm text-foreground mt-1 leading-relaxed">{post.content}</p>
          {post.studentCount && (
            <p className="text-xs text-secondary font-medium mt-2">
              {post.studentCount === 1
                ? t("home.students_tagged_one")
                : t("home.students_tagged_many", { count: post.studentCount })}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
