import { Avatar } from "@/components/Avatar";
import { useI18n } from "@/lib/i18n";
import { X } from "lucide-react";
import type { ActivityPost } from "@workspace/api-client-react";

export function PhotoModal({ post, hasPrev, hasNext, onClose, onPrev, onNext }: {
  post: ActivityPost;
  hasPrev: boolean;
  hasNext: boolean;
  onClose: () => void;
  onPrev: () => void;
  onNext: () => void;
}) {
  const { t } = useI18n();
  const parts = post.staffName.split(" ");

  return (
    <div
      className="fixed inset-0 z-50 bg-black/95 flex flex-col"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      {/* Top bar */}
      <div className="flex items-center justify-between px-4 py-3 shrink-0">
        <div className="flex items-center gap-2">
          <Avatar firstName={parts[0]} lastName={parts[1] ?? "?"} size="sm" colorIndex={0} />
          <div>
            <div className="text-sm font-semibold text-white">{post.staffName}</div>
            <div className="text-xs text-white/60">
              {new Date(post.createdAt).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}
            </div>
          </div>
        </div>
        <button
          onClick={onClose}
          className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 transition-colors flex items-center justify-center"
          aria-label={t("activity_feed.close_photo")}
        >
          <X className="w-5 h-5 text-white" />
        </button>
      </div>

      {/* Photo */}
      <div className="flex-1 flex items-center justify-center relative min-h-0 px-2">
        <img
          src={post.photoUrl!}
          alt={post.content.slice(0, 80)}
          className="max-w-full max-h-full object-contain rounded-lg"
        />

        {/* Prev / Next arrows */}
        {hasPrev && (
          <button
            onClick={onPrev}
            className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/50 hover:bg-black/70 transition-colors flex items-center justify-center text-white text-lg font-bold"
            aria-label={t("activity_feed.prev_photo")}
          >
            ‹
          </button>
        )}
        {hasNext && (
          <button
            onClick={onNext}
            className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/50 hover:bg-black/70 transition-colors flex items-center justify-center text-white text-lg font-bold"
            aria-label={t("activity_feed.next_photo")}
          >
            ›
          </button>
        )}
      </div>

      {/* Caption */}
      <div className="px-5 py-4 shrink-0 max-h-36 overflow-y-auto">
        <p className="text-sm text-white/90 leading-relaxed">{post.content}</p>
        {post.studentIds.length > 0 && (
          <p className="text-xs text-white/50 mt-2">
            {post.studentIds.length === 1
              ? t("activity_feed.tagged_one")
              : t("activity_feed.tagged_many", { count: post.studentIds.length })}
          </p>
        )}
      </div>
    </div>
  );
}
