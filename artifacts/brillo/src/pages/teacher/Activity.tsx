import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { fmtTimestampFull } from "@/lib/fmt";
import { Avatar } from "@/components/Avatar";
import { toast } from "@/hooks/use-toast";
import { Plus, BookOpen } from "lucide-react";
import { useRole } from "@/lib/role";

const CLASSROOM_IDS: Record<string, number> = { teacher: 1, elevated_teacher: 3 };
const STAFF_IDS: Record<string, number> = { teacher: 1, elevated_teacher: 3 };

export default function TeacherActivity() {
  const { role } = useRole();
  const classroomId = CLASSROOM_IDS[role] ?? 1;
  const staffId = STAFF_IDS[role] ?? 1;
  const [showForm, setShowForm] = useState(false);
  const qc = useQueryClient();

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

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="px-4 py-4">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Activity Posts</h2>
          <button
            onClick={() => setShowForm((v) => !v)}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-primary text-primary-foreground rounded-full text-sm font-medium"
          >
            <Plus className="w-4 h-4" />
            Post
          </button>
        </div>

        {showForm && students && (
          <PostForm
            students={students}
            staffId={staffId}
            onSuccess={() => {
              setShowForm(false);
              qc.invalidateQueries({ queryKey: ["/api/activity/classroom", classroomId] });
              toast({ title: "Post published" });
            }}
          />
        )}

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
          <div className="text-center py-12 text-muted-foreground text-sm">
            <BookOpen className="w-8 h-8 mx-auto mb-2 opacity-30" />
            No posts yet today
          </div>
        )}
      </div>
    </div>
  );
}

function PostForm({ students, staffId, onSuccess }: { students: any[]; staffId: number; onSuccess: () => void }) {
  const [content, setContent] = useState("");
  const [selectedStudents, setSelectedStudents] = useState<number[]>([]);

  const create = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/activity", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ staffId, content, studentIds: selectedStudents }),
      });
      if (!res.ok) throw new Error("Failed to post");
    },
    onSuccess,
    onError: () => toast({ title: "Failed to post", variant: "destructive" }),
  });

  function toggleStudent(id: number) {
    setSelectedStudents((prev) =>
      prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]
    );
  }

  return (
    <div className="bg-card border border-card-border rounded-2xl p-4 mb-4 space-y-3">
      <h3 className="text-sm font-semibold text-foreground">New Activity Post</h3>

      <textarea
        value={content}
        onChange={(e) => setContent(e.target.value)}
        rows={3}
        placeholder="What happened today? Share a moment with families..."
        className="w-full bg-muted border border-border rounded-xl px-3 py-2.5 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-primary/30"
      />

      <div>
        <label className="text-xs text-muted-foreground mb-2 block">Tag Students</label>
        <div className="flex flex-wrap gap-2">
          {students.map((s: any) => (
            <button
              key={s.id}
              onClick={() => toggleStudent(s.id)}
              className={`px-3 py-1 rounded-full text-sm font-medium border transition-colors ${
                selectedStudents.includes(s.id)
                  ? "bg-primary text-primary-foreground border-primary"
                  : "bg-muted border-border text-muted-foreground"
              }`}
            >
              {s.firstName}
            </button>
          ))}
        </div>
      </div>

      <button
        onClick={() => create.mutate()}
        disabled={!content.trim() || create.isPending}
        className="w-full bg-primary text-primary-foreground rounded-xl py-2 text-sm font-medium disabled:opacity-50"
      >
        {create.isPending ? "Posting..." : "Publish Post"}
      </button>
    </div>
  );
}

function PostCard({ post, colorIndex }: { post: any; colorIndex: number }) {
  const parts = (post.staffName as string)?.split(" ") ?? ["?", "?"];
  return (
    <div className="bg-card border border-card-border rounded-2xl p-4 shadow-xs">
      <div className="flex items-start gap-3">
        <Avatar firstName={parts[0]} lastName={parts[1] ?? "?"} colorIndex={colorIndex} />
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-semibold text-foreground">{post.staffName}</span>
            <span className="text-xs text-muted-foreground">{fmtTimestampFull(post.createdAt)}</span>
          </div>
          <p className="text-sm text-foreground mt-1 leading-relaxed">{post.content}</p>
          {post.studentIds?.length > 0 && (
            <div className="text-xs text-muted-foreground mt-2">
              {post.studentIds.length} student{post.studentIds.length !== 1 ? "s" : ""} tagged
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
