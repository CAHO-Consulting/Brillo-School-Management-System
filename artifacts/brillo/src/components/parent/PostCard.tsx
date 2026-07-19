import { Avatar } from "@/components/Avatar";
import { useI18n } from "@/lib/i18n";
import { fmtTimestamp } from "@/lib/fmt";
import { ZoomIn } from "lucide-react";
import type { ActivityPost } from "@workspace/api-client-react";

export function PostCard({ post, colorIndex, onPhotoClick }: {
  post: ActivityPost;
  colorIndex: number;
  onPhotoClick?: () => void;
}) {
  const { t } = useI18n();
  const parts = post.staffName.split(" ");
  const time = fmtTimestamp(post.createdAt);
  const count = post.studentIds.length;

  return (
    <div className="bg-card border border-card-border rounded-2xl overflow-hidden shadow-sm">
      {/* Photo */}
      {post.photoUrl && (onPhotoClick ? (
        <button
          className="w-full relative group block"
          onClick={onPhotoClick}
          aria-label={t("activity_feed.view_photo")}
        >
          <img
            src={post.photoUrl}
            alt={post.content.slice(0, 60)}
            className="w-full object-cover"
            style={{ maxHeight: "340px" }}
            loading="lazy"
          />
          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors flex items-center justify-center">
            <div className="opacity-0 group-hover:opacity-100 transition-opacity bg-black/50 rounded-full p-2">
              <ZoomIn className="w-5 h-5 text-white" />
            </div>
          </div>
        </button>
      ) : (
        <img
          src={post.photoUrl}
          alt={post.content.slice(0, 60)}
          className="w-full object-cover"
          style={{ maxHeight: "340px" }}
          loading="lazy"
        />
      ))}

      {/* Content */}
      <div className="p-4">
        <div className="flex items-center gap-2.5 mb-2">
          <Avatar firstName={parts[0]} lastName={parts[1] ?? "?"} size="sm" colorIndex={colorIndex} />
          <div className="flex-1 min-w-0">
            <div className="text-sm font-semibold text-foreground leading-none">{post.staffName}</div>
            <div className="text-xs text-muted-foreground mt-0.5">{time}</div>
          </div>
          {count > 0 && (
            <span className="text-xs bg-secondary/15 text-secondary font-medium px-2 py-0.5 rounded-full shrink-0">
              {count === 1
                ? t("activity_feed.tagged_one")
                : t("activity_feed.tagged_many", { count })}
            </span>
          )}
        </div>
        <p className="text-sm text-foreground leading-relaxed">{post.content}</p>
      </div>
    </div>
  );
}
