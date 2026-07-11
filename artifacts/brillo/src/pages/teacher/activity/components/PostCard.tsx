import { useI18n } from "@/lib/i18n";
import { Avatar } from "@/components/Avatar";
import { fmtTimestampFull } from "@/lib/fmt";
import type { ActivityPost } from "@workspace/api-client-react";

export function PostCard({ post, colorIndex }: { post: ActivityPost; colorIndex: number }) {
  const { t } = useI18n();
  const parts = (post.staffName as string)?.split(" ") ?? ["?", "?"];
  const count = post.studentIds?.length ?? 0;

  return (
    <div className="bg-card border border-card-border rounded-2xl p-4 shadow-sm">
      <div className="flex items-start gap-3">
        <Avatar firstName={parts[0]} lastName={parts[1] ?? "?"} colorIndex={colorIndex} />
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-bold text-foreground">{post.staffName}</span>
            <span className="text-xs text-muted-foreground">{fmtTimestampFull(post.createdAt)}</span>
          </div>
          <p className="text-sm text-foreground mt-1 leading-relaxed">{post.content}</p>
          {count > 0 && (
            <div className="text-xs text-secondary font-medium mt-2">
              {count === 1
                ? t("activity.students_tagged_one")
                : t("activity.students_tagged_many", { count })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
