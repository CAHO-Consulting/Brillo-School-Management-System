import { useState, useEffect, useCallback } from "react";
import { useQuery } from "@tanstack/react-query";
import { Avatar } from "@/components/Avatar";
import { EmptyState } from "@/components/EmptyState";
import { useI18n } from "@/lib/i18n";
import { X, ZoomIn } from "lucide-react";

const PARENT_ID = 1;

interface ActivityPost {
  id: number;
  staffId: number;
  staffName: string;
  content: string;
  photoUrl: string | null;
  createdAt: string;
  studentIds: number[];
}

interface ChildSummary {
  id: number;
  firstName: string;
  lastName: string;
}

function groupByDate(posts: ActivityPost[], lang: string): { label: string; posts: ActivityPost[] }[] {
  const locale = lang === "es" ? "es-MX" : "en-US";
  const today = new Date().toDateString();
  const yesterday = new Date(Date.now() - 86400000).toDateString();

  const groups = new Map<string, ActivityPost[]>();
  for (const post of posts) {
    const d = new Date(post.createdAt);
    const key = d.toDateString();
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(post);
  }

  return [...groups.entries()].map(([key, posts]) => {
    let label: string;
    if (key === today) label = lang === "es" ? "Hoy" : "Today";
    else if (key === yesterday) label = lang === "es" ? "Ayer" : "Yesterday";
    else label = new Date(key).toLocaleDateString(locale, { weekday: "long", month: "long", day: "numeric" });
    return { label, posts };
  });
}

export default function ParentActivity() {
  const { t, lang } = useI18n();
  const [selectedChild, setSelectedChild] = useState<number | "all">("all");
  const [modalPost, setModalPost] = useState<ActivityPost | null>(null);

  const { data: children } = useQuery<ChildSummary[]>({
    queryKey: ["/api/parents", PARENT_ID, "students"],
    queryFn: async () => {
      const res = await fetch(`/api/parents/${PARENT_ID}/students`);
      return res.json();
    },
  });

  const { data: posts, isLoading } = useQuery<ActivityPost[]>({
    queryKey: ["/api/activity", "parent", PARENT_ID, selectedChild],
    queryFn: async () => {
      if (selectedChild === "all") {
        const res = await fetch(`/api/activity`);
        const all: ActivityPost[] = await res.json();
        const childIds = (children ?? []).map(c => c.id);
        return all.filter(p => p.studentIds.some(id => childIds.includes(id)));
      }
      const res = await fetch(`/api/activity?studentId=${selectedChild}`);
      return res.json();
    },
    enabled: children !== undefined,
  });

  const sortedPosts = [...(posts ?? [])].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
  const groups = groupByDate(sortedPosts, lang);

  const photoPosts = sortedPosts.filter(p => p.photoUrl);
  const currentPhotoIdx = modalPost ? photoPosts.findIndex(p => p.id === modalPost.id) : -1;

  const navPhoto = useCallback((dir: 1 | -1) => {
    if (currentPhotoIdx < 0) return;
    const next = photoPosts[currentPhotoIdx + dir];
    if (next) setModalPost(next);
  }, [currentPhotoIdx, photoPosts]);

  useEffect(() => {
    if (!modalPost) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setModalPost(null);
      if (e.key === "ArrowRight") navPhoto(1);
      if (e.key === "ArrowLeft") navPhoto(-1);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [modalPost, navPhoto]);

  return (
    <>
      <div className="flex-1 overflow-y-auto">
        <div className="px-4 md:px-6 py-4 md:py-6 max-w-2xl">

          {/* Child filter tabs */}
          {(children?.length ?? 0) > 1 && (
            <div className="flex gap-2 mb-4 overflow-x-auto pb-1">
              <button
                onClick={() => setSelectedChild("all")}
                className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                  selectedChild === "all"
                    ? "bg-primary text-primary-foreground border-primary"
                    : "bg-muted border-border text-muted-foreground"
                }`}
              >
                {t("common.all")}
              </button>
              {(children ?? []).map(c => (
                <button
                  key={c.id}
                  onClick={() => setSelectedChild(c.id)}
                  className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                    selectedChild === c.id
                      ? "bg-primary text-primary-foreground border-primary"
                      : "bg-muted border-border text-muted-foreground"
                  }`}
                >
                  {c.firstName}
                </button>
              ))}
            </div>
          )}

          {isLoading ? (
            <div className="space-y-4">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="bg-card border border-card-border rounded-2xl overflow-hidden animate-pulse">
                  <div className="h-52 bg-muted" />
                  <div className="p-4 space-y-2">
                    <div className="h-3 bg-muted rounded w-1/3" />
                    <div className="h-4 bg-muted rounded w-full" />
                    <div className="h-4 bg-muted rounded w-3/4" />
                  </div>
                </div>
              ))}
            </div>
          ) : groups.length > 0 ? (
            <div className="space-y-6">
              {groups.map(({ label, posts: groupPosts }) => (
                <section key={label}>
                  <h2 className="text-xs font-bold text-primary uppercase tracking-wider mb-3">{label}</h2>
                  <div className="space-y-3">
                    {groupPosts.map((post, i) => (
                      <PostCard
                        key={post.id}
                        post={post}
                        colorIndex={i}
                        onPhotoClick={() => setModalPost(post)}
                      />
                    ))}
                  </div>
                </section>
              ))}
            </div>
          ) : (
            <EmptyState type="activity" message={t("activity_feed.empty")} />
          )}
        </div>
      </div>

      {/* Full-screen photo modal */}
      {modalPost && (
        <PhotoModal
          post={modalPost}
          hasPrev={currentPhotoIdx > 0}
          hasNext={currentPhotoIdx < photoPosts.length - 1}
          onClose={() => setModalPost(null)}
          onPrev={() => navPhoto(-1)}
          onNext={() => navPhoto(1)}
        />
      )}
    </>
  );
}

function PostCard({ post, colorIndex, onPhotoClick }: {
  post: ActivityPost;
  colorIndex: number;
  onPhotoClick: () => void;
}) {
  const { t, lang } = useI18n();
  const locale = lang === "es" ? "es-MX" : "en-US";
  const parts = post.staffName.split(" ");
  const time = new Date(post.createdAt).toLocaleTimeString(locale, { hour: "numeric", minute: "2-digit" });
  const count = post.studentIds.length;

  return (
    <div className="bg-card border border-card-border rounded-2xl overflow-hidden shadow-sm">
      {/* Photo */}
      {post.photoUrl && (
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
      )}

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

function PhotoModal({ post, hasPrev, hasNext, onClose, onPrev, onNext }: {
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
