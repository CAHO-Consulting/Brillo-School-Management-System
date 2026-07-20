import { BookOpen } from "lucide-react";
import { fmtTimestampFull } from "@/lib/fmt";
import { useI18n } from "@/lib/i18n";
import type { ActivityPost } from "@workspace/api-client-react";

export function RecentActivityList({ posts }: { posts: ActivityPost[] }) {
  const { t } = useI18n();

  return (
    <section>
      <h2 className="text-xs font-bold text-primary uppercase tracking-wider mb-3">{t("dashboard.recent_activity")}</h2>
      <div className="space-y-2">
        {posts.slice(0, 3).map((post) => (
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
  );
}
