import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { fmtTimestampFull, fmtTimestamp } from "@/lib/fmt";
import { Avatar } from "@/components/Avatar";
import { StatusBadge } from "@/components/StatusBadge";
import { toast } from "@/hooks/use-toast";
import { useRole } from "@/lib/role";
import { FAB } from "@/components/FAB";
import { BottomSheet } from "@/components/BottomSheet";
import { FloatingTextarea } from "@/components/FloatingInput";
import { EmptyState } from "@/components/EmptyState";
import { useI18n } from "@/lib/i18n";

function msToHours(ms: number): string {
  const h = Math.floor(ms / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  return `${h}h ${m.toString().padStart(2, "0")}m`;
}

const CLASSROOM_IDS: Record<string, number> = { teacher: 1, elevated_teacher: 3 };
const STAFF_IDS: Record<string, number> = { teacher: 1, elevated_teacher: 3 };

export default function TeacherActivity() {
  const { role } = useRole();
  const { t } = useI18n();
  const classroomId = CLASSROOM_IDS[role] ?? 1;
  const staffId = STAFF_IDS[role] ?? 1;
  const [showForm, setShowForm] = useState(false);
  const qc = useQueryClient();

  const today = new Date().toISOString().slice(0, 10);

  const { data: students } = useQuery({
    queryKey: ["/api/students", classroomId],
    queryFn: async () => {
      const res = await fetch(`/api/students?classroomId=${classroomId}`);
      return res.json() as Promise<any[]>;
    },
  });

  const { data: posts, isLoading } = useQuery({
    queryKey: ["/api/activity/classroom", classroomId],
    queryFn: async () => {
      const res = await fetch(`/api/activity/classroom/${classroomId}`);
      return res.json() as Promise<any[]>;
    },
  });

  /* ── Hours / Clock queries ───────────────────────────────────── */
  const { data: clockRecords } = useQuery({
    queryKey: ["/api/staff/clock-records", staffId, today],
    queryFn: async () => {
      const res = await fetch(`/api/staff/${staffId}/clock-records?startDate=${today}&endDate=${today}`);
      return res.json() as Promise<any[]>;
    },
    refetchInterval: 30000,
  });

  const { data: hoursData } = useQuery({
    queryKey: ["/api/staff/hours", staffId],
    queryFn: async () => {
      const res = await fetch(`/api/staff/${staffId}/hours`);
      return res.json() as Promise<{ currentWeekHours: number; dailyBreakdown: any[] }>;
    },
  });

  const weekHours = hoursData?.currentWeekHours ?? 0;
  const weekH = Math.floor(weekHours);
  const weekM = Math.round((weekHours - weekH) * 60);

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="px-4 md:px-6 py-4 md:py-6 max-w-4xl space-y-6">

        {/* ── Activity feed ───────────────────────────────────────── */}
        <div>
          <h2 className="text-xs font-bold text-primary uppercase tracking-wider mb-4">{t("activity.title")}</h2>
          {isLoading ? (
            <div className="space-y-3">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="bg-card border border-card-border rounded-2xl p-4 animate-pulse h-24" />
              ))}
            </div>
          ) : posts && posts.length > 0 ? (
            <div className="space-y-3">
              {posts.map((p: any, i: number) => (
                <PostCard key={p.id} post={p} colorIndex={i} />
              ))}
            </div>
          ) : (
            <EmptyState type="activity" message={t("activity.no_posts")} />
          )}
        </div>

        {/* ── Hours section ───────────────────────────────────────── */}
        <div>
          <h2 className="text-xs font-bold text-primary uppercase tracking-wider mb-3">{t("profile.your_hours")}</h2>

          {/* Weekly summary pill */}
          <div className="bg-card border border-card-border rounded-2xl p-4 mb-3">
            <div className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider mb-1">
              {t("clock.this_week")}
            </div>
            <div className="text-3xl font-bold text-foreground" style={{ fontFamily: "Fraunces, serif" }}>
              {weekH}h {weekM.toString().padStart(2, "0")}m
            </div>
          </div>

          {/* Today's clock records */}
          {clockRecords && clockRecords.length > 0 && (
            <>
              <h3 className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider mb-2">
                {t("clock.todays_records")}
              </h3>
              <div className="space-y-2">
                {clockRecords.map((r: any) => (
                  <div key={r.id} className="bg-card border border-card-border rounded-2xl p-4 shadow-xs">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="text-sm font-semibold text-foreground">
                          {fmtTimestamp(r.clockIn)}
                          {r.clockOut && ` — ${fmtTimestamp(r.clockOut)}`}
                        </div>
                        <div className="text-xs text-muted-foreground mt-0.5">
                          {r.clockOut
                            ? msToHours(new Date(r.clockOut).getTime() - new Date(r.clockIn).getTime())
                            : t("clock.in_progress")}
                        </div>
                      </div>
                      <StatusBadge status={r.clockOut ? "clocked_out" : "clocked_in"} />
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>

        {/* Bottom padding for FAB */}
        <div className="h-20" />
      </div>

      <FAB onClick={() => setShowForm(true)} label={t("activity.fab")} />

      <BottomSheet open={showForm} onOpenChange={setShowForm} title={t("activity.sheet_title")}>
        {students && (
          <PostForm
            students={students}
            staffId={staffId}
            onSuccess={() => {
              setShowForm(false);
              qc.invalidateQueries({ queryKey: ["/api/activity/classroom", classroomId] });
              toast({ title: t("activity.toast_published") });
            }}
          />
        )}
      </BottomSheet>
    </div>
  );
}

function PostForm({ students, staffId, onSuccess }: { students: any[]; staffId: number; onSuccess: () => void }) {
  const { t } = useI18n();
  const [content, setContent] = useState("");
  const [photoUrl, setPhotoUrl] = useState("");
  const [selectedStudents, setSelectedStudents] = useState<number[]>([]);
  const [photoError, setPhotoError] = useState(false);

  const create = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/activity", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          staffId,
          content,
          photoUrl: photoUrl.trim() || null,
          studentIds: selectedStudents,
        }),
      });
      if (!res.ok) throw new Error("Failed to post");
    },
    onSuccess,
    onError: () => toast({ title: t("activity.toast_failed"), variant: "destructive" }),
  });

  function toggleStudent(id: number) {
    setSelectedStudents((prev) =>
      prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]
    );
  }

  return (
    <div className="space-y-4">
      <FloatingTextarea
        label={t("activity.what_happened")}
        value={content}
        onChange={setContent}
        rows={3}
      />

      {/* Photo URL input */}
      <div>
        <label className="text-xs font-semibold text-muted-foreground mb-2 block">{t("activity.photo_url")}</label>
        <input
          type="url"
          value={photoUrl}
          onChange={(e) => { setPhotoUrl(e.target.value); setPhotoError(false); }}
          placeholder={t("activity.photo_url_placeholder")}
          className="w-full bg-muted border border-border rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
        />
        {photoUrl.trim() && !photoError && (
          <div className="mt-2 rounded-xl overflow-hidden border border-border bg-muted">
            <img
              src={photoUrl}
              alt="preview"
              className="w-full object-cover max-h-40"
              onError={() => setPhotoError(true)}
            />
          </div>
        )}
        {photoError && (
          <p className="text-xs text-destructive mt-1">{t("activity.photo_url_invalid")}</p>
        )}
      </div>

      <div>
        <label className="text-xs font-semibold text-muted-foreground mb-2 block">{t("activity.tag_students")}</label>
        <div className="flex flex-wrap gap-2">
          {students.map((s: any) => (
            <button
              key={s.id}
              onClick={() => toggleStudent(s.id)}
              className={`px-3 py-1.5 rounded-full text-sm font-medium border transition-colors ${
                selectedStudents.includes(s.id)
                  ? "bg-primary text-primary-foreground border-primary"
                  : "bg-card border-border text-muted-foreground"
              }`}
            >
              {s.firstName}
            </button>
          ))}
        </div>
      </div>

      <button
        onClick={() => create.mutate()}
        disabled={!content.trim() || create.isPending || photoError}
        className="w-full bg-primary text-primary-foreground rounded-xl py-3 text-sm font-semibold disabled:opacity-50"
      >
        {create.isPending ? t("activity.posting") : t("activity.publish")}
      </button>
    </div>
  );
}

function PostCard({ post, colorIndex }: { post: any; colorIndex: number }) {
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
