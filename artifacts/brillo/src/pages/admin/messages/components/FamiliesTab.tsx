import { useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { fmtTimestamp } from "@/lib/fmt";
import { Avatar } from "@/components/Avatar";
import { ChevronRight, Users } from "lucide-react";
import { EmptyState } from "@/components/EmptyState";
import { toast } from "@/hooks/use-toast";
import { useI18n } from "@/lib/i18n";
import type { Conversation, StudentWithParents } from "@workspace/api-client-react";
import { ADMIN_TYPE } from "../constants";

export function FamiliesTab({ adminId, onOpenConversation }: {
  adminId: number;
  onOpenConversation: (conv: Conversation) => void;
}) {
  const { t } = useI18n();
  const qc = useQueryClient();

  const { data: students, isLoading: studentsLoading } = useQuery({
    queryKey: ["/api/admin/students"],
    queryFn: async () => {
      const res = await fetch("/api/admin/students");
      return res.json() as Promise<StudentWithParents[]>;
    },
  });

  const { data: conversations } = useQuery({
    queryKey: ["/api/conversations", adminId, ADMIN_TYPE],
    queryFn: async () => {
      const res = await fetch(`/api/conversations?userId=${adminId}&userType=${ADMIN_TYPE}`);
      return res.json() as Promise<Conversation[]>;
    },
    refetchInterval: 15_000,
  });

  const createConversation = useMutation({
    mutationFn: async (studentId: number) => {
      const res = await fetch("/api/conversations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ staffId: adminId, studentId }),
      });
      if (!res.ok) throw new Error("Failed");
      return res.json() as Promise<{ id: number; existing: boolean }>;
    },
    onSuccess: async (data) => {
      await qc.invalidateQueries({ queryKey: ["/api/conversations", adminId, ADMIN_TYPE] });
      const fresh = await fetch(`/api/conversations?userId=${adminId}&userType=${ADMIN_TYPE}`).then((r) => r.json()) as Conversation[];
      const conv = fresh.find((c) => c.id === data.id);
      if (conv) onOpenConversation(conv);
    },
    onError: () => toast({ title: t("messages.toast_failed"), variant: "destructive" }),
  });

  const convByStudent = useMemo(() => {
    const m = new Map<number, Conversation>();
    conversations?.forEach((c) => { if (c.studentId != null) m.set(c.studentId, c); });
    return m;
  }, [conversations]);

  if (studentsLoading) {
    return (
      <div className="space-y-3">
        {[...Array(5)].map((_, i) => <div key={i} className="bg-card border border-card-border rounded-2xl p-4 animate-pulse h-18" />)}
      </div>
    );
  }

  if (!students || students.length === 0) {
    return <EmptyState type="messages" message={t("messages.no_contacts")} />;
  }

  return (
    <div className="space-y-2">
      {students.map((student, i) => {
        const conv = convByStudent.get(student.id);
        const parentNames = student.parents.map((p) => `${p.firstName} ${p.lastName}`).join(", ");

        return (
          <button
            key={student.id}
            disabled={createConversation.isPending}
            onClick={() => conv ? onOpenConversation(conv) : createConversation.mutate(student.id)}
            className="w-full bg-card border border-card-border rounded-2xl p-4 shadow-xs text-left hover:bg-accent transition-colors disabled:opacity-60"
          >
            <div className="flex items-center gap-3">
              <Avatar firstName={student.firstName} lastName={student.lastName} colorIndex={i} />
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="font-semibold text-sm text-foreground">
                      {student.firstName} {student.lastName}
                    </span>
                    {student.classroomName && (
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full shrink-0 bg-muted text-muted-foreground">
                        {student.classroomName}
                      </span>
                    )}
                  </div>
                  {conv && (
                    <span className="text-xs text-muted-foreground shrink-0">{fmtTimestamp(conv.lastMessageAt)}</span>
                  )}
                </div>

                {parentNames && (
                  <div className="flex items-center gap-1 mt-0.5">
                    <Users className="w-2.5 h-2.5 text-muted-foreground shrink-0" />
                    <span className="text-[11px] text-muted-foreground truncate">{parentNames}</span>
                  </div>
                )}

                <p className="text-sm text-muted-foreground truncate mt-1">
                  {conv?.lastMessage ?? t("messages.start_conversation")}
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {(conv?.unreadCount ?? 0) > 0 && (
                  <span className="bg-primary text-primary-foreground text-xs w-5 h-5 rounded-full flex items-center justify-center font-semibold">
                    {conv!.unreadCount > 9 ? "9+" : conv!.unreadCount}
                  </span>
                )}
                <ChevronRight className="w-4 h-4 text-muted-foreground" />
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
}
