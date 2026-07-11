import { useQuery } from "@tanstack/react-query";
import { fmtTimestamp } from "@/lib/fmt";
import { Avatar } from "@/components/Avatar";
import { useI18n } from "@/lib/i18n";
import type { ActivityPost } from "@workspace/api-client-react";

export function ActivityTab({ studentId }: { studentId: number }) {
  const { t } = useI18n();

  const { data: posts, isLoading } = useQuery({
    queryKey: ["/api/students/activity", studentId],
    queryFn: async () => {
      const res = await fetch(`/api/students/${studentId}/activity`);
      return res.json() as Promise<ActivityPost[]>;
    },
  });

  if (isLoading) {
    return (
      <div className="space-y-3">
        {[...Array(3)].map((_, i) => (
          <div key={i} className="bg-card border border-card-border rounded-2xl p-4 animate-pulse h-24" />
        ))}
      </div>
    );
  }

  if (!posts || posts.length === 0) {
    return (
      <div className="bg-card border border-card-border rounded-2xl p-6 text-center text-sm text-muted-foreground">
        {t("students.no_activity")}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {posts.map((post: ActivityPost, i: number) => (
        <div key={post.id} className="bg-card border border-card-border rounded-2xl p-4 space-y-2">
          <div className="flex items-center gap-2">
            <Avatar
              firstName={post.staffName?.split(" ")[0] ?? "?"}
              lastName={post.staffName?.split(" ")[1] ?? ""}
              size="sm"
              colorIndex={i + 5}
            />
            <div className="flex-1 min-w-0">
              <div className="text-xs font-semibold text-foreground">{post.staffName}</div>
              <div className="text-[11px] text-muted-foreground">{fmtTimestamp(post.createdAt)}</div>
            </div>
          </div>
          {post.photoUrl && (
            <img src={post.photoUrl} alt="" className="w-full max-h-48 object-cover rounded-xl" loading="lazy" />
          )}
          <p className="text-sm text-foreground leading-relaxed">{post.content}</p>
        </div>
      ))}
    </div>
  );
}
