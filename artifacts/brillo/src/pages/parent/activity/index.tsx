import { useState, useEffect, useCallback } from "react";
import { useQuery } from "@tanstack/react-query";
import { EmptyState } from "@/components/EmptyState";
import { useI18n } from "@/lib/i18n";
import type { ActivityPost } from "@workspace/api-client-react";
import { PARENT_ID, type ChildSummary } from "./constants";
import { groupByDate } from "./helpers";
import { PostCard } from "@/components/parent/PostCard";
import { PhotoModal } from "./components/PhotoModal";

export default function ParentActivity() {
  const { t, locale } = useI18n();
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
  const groups = groupByDate(sortedPosts, locale, t);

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
