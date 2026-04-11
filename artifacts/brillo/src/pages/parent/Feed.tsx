import { useQuery } from "@tanstack/react-query";
import { fmtTimestampFull } from "@/lib/fmt";
import { Avatar } from "@/components/Avatar";
import { BookOpen, Heart } from "lucide-react";

const PARENT_STUDENT_ID = 1; // Luna Martinez

export default function ParentFeed() {
  const { data: posts, isLoading } = useQuery({
    queryKey: ["/api/activity", PARENT_STUDENT_ID],
    queryFn: async () => {
      const res = await fetch(`/api/activity?studentId=${PARENT_STUDENT_ID}`);
      return res.json() as Promise<any[]>;
    },
  });

  const { data: infantLogs } = useQuery({
    queryKey: ["/api/infant-logs", PARENT_STUDENT_ID],
    queryFn: async () => {
      const res = await fetch(`/api/infant-logs/${PARENT_STUDENT_ID}`);
      return res.json() as Promise<any[]>;
    },
  });

  const { data: announcements } = useQuery({
    queryKey: ["/api/announcements"],
    queryFn: async () => {
      const res = await fetch(`/api/announcements`);
      return res.json() as Promise<any[]>;
    },
  });

  if (isLoading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="text-muted-foreground text-sm">Loading...</div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="px-4 py-4 space-y-5">

        {announcements && announcements.length > 0 && (
          <section>
            <h2 className="text-xs font-bold text-primary uppercase tracking-wider mb-2">Announcements</h2>
            <div className="space-y-2">
              {announcements.map((ann: any) => (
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
            <h2 className="text-xs font-bold text-primary uppercase tracking-wider mb-2">Today's Log — Luna</h2>
            <div className="grid grid-cols-2 gap-2">
              {infantLogs.map((log: any) => (
                <InfantLogCard key={log.id} log={log} />
              ))}
            </div>
          </section>
        )}

        <section>
          <h2 className="text-xs font-bold text-primary uppercase tracking-wider mb-2">Activity</h2>
          {posts && posts.length > 0 ? (
            <div className="space-y-3">
              {posts.map((post: any, i: number) => (
                <ActivityCard key={post.id} post={post} colorIndex={i} />
              ))}
            </div>
          ) : (
            <div className="text-center py-12 text-muted-foreground text-sm">
              <BookOpen className="w-8 h-8 mx-auto mb-2 opacity-30" />
              No activity posts yet today
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

function InfantLogCard({ log }: { log: any }) {
  const typeConfig: Record<string, { icon: string; color: string; label: string }> = {
    feeding: { icon: "🍼", color: "bg-amber-100 border-amber-300", label: "Feeding" },
    nap: { icon: "😴", color: "bg-blue-100 border-blue-300", label: "Nap" },
    diaper: { icon: "🧷", color: "bg-rose-100 border-rose-300", label: "Diaper" },
    mood: { icon: "😊", color: "bg-emerald-100 border-emerald-300", label: "Mood" },
    milestone: { icon: "🌟", color: "bg-primary/20 border-primary/40", label: "Milestone" },
    health_check: { icon: "🩺", color: "bg-violet-100 border-violet-300", label: "Health Check" },
  };
  const cfg = typeConfig[log.logType] ?? { icon: "📋", color: "bg-muted border-border", label: log.logType };
  return (
    <div className={`border rounded-2xl p-3 ${cfg.color}`}>
      <div className="text-lg mb-1">{cfg.icon}</div>
      <div className="text-xs font-bold text-foreground">{cfg.label}</div>
      {log.feedAmount && <div className="text-xs text-muted-foreground">{log.feedAmount}oz</div>}
      {log.mood && <div className="text-xs text-muted-foreground capitalize">{log.mood}</div>}
      {log.napDuration && <div className="text-xs text-muted-foreground">{log.napDuration} min</div>}
      <div className="text-xs text-muted-foreground mt-1">{fmtTimestampFull(log.loggedAt)}</div>
    </div>
  );
}

function ActivityCard({ post, colorIndex }: { post: any; colorIndex: number }) {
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
            <p className="text-xs text-secondary font-medium mt-2">{post.studentCount} students tagged</p>
          )}
        </div>
      </div>
    </div>
  );
}
