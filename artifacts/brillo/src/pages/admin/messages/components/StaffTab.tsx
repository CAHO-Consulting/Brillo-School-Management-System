import { useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { fmtTimestamp } from "@/lib/fmt";
import { Avatar } from "@/components/Avatar";
import { ChevronRight } from "lucide-react";
import { EmptyState } from "@/components/EmptyState";
import { toast } from "@/hooks/use-toast";
import { useI18n } from "@/lib/i18n";
import type { Conversation, StaffMember } from "@workspace/api-client-react";
import { ADMIN_IDS, ADMIN_TYPE } from "../constants";
import { roleLabel, roleColor } from "../helpers";

export function StaffTab({ adminId, selfId, onOpenConversation }: {
  adminId: number;
  selfId: number;
  onOpenConversation: (conv: Conversation) => void;
}) {
  const { t } = useI18n();
  const qc = useQueryClient();

  const { data: staffList, isLoading } = useQuery({
    queryKey: ["/api/staff"],
    queryFn: async () => {
      const res = await fetch("/api/staff");
      return res.json() as Promise<StaffMember[]>;
    },
  });

  const { data: allConvs } = useQuery({
    queryKey: ["/api/conversations", adminId, ADMIN_TYPE],
    queryFn: async () => {
      const res = await fetch(`/api/conversations?userId=${adminId}&userType=${ADMIN_TYPE}`);
      return res.json() as Promise<Conversation[]>;
    },
    refetchInterval: 15_000,
  });

  const convByStaffId = useMemo(() => {
    const m = new Map<number, Conversation>();
    const adminIdSet = new Set(Object.values(ADMIN_IDS));
    for (const conv of allConvs ?? []) {
      if (conv.staffGroup === "staff_admin") {
        const teacher = conv.participants.find((p) => p.type === "staff" && !adminIdSet.has(p.id));
        if (teacher) m.set(teacher.id, conv);
      } else if (conv.staffGroup === "staff_direct") {
        const other = conv.participants.find((p) => p.type === "staff" && p.id !== selfId);
        if (other) m.set(other.id, conv);
      }
    }
    return m;
  }, [allConvs, selfId]);

  const filteredStaff = useMemo(() => (staffList ?? []).filter((s) => s.id !== selfId), [staffList, selfId]);

  const openStaffConv = useMutation({
    mutationFn: async (targetStaffId: number) => {
      const cached = convByStaffId.get(targetStaffId);
      if (cached) return { id: cached.id, existing: true };
      const res = await fetch("/api/conversations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ staffId: adminId, targetStaffId }),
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

  if (isLoading) {
    return (
      <div className="space-y-3">
        {[...Array(4)].map((_, i) => <div key={i} className="bg-card border border-card-border rounded-2xl p-4 animate-pulse h-16" />)}
      </div>
    );
  }

  if (filteredStaff.length === 0) {
    return <EmptyState type="messages" message={t("messages.no_contacts")} />;
  }

  return (
    <div className="space-y-2">
      {filteredStaff.map((member, i) => {
        const conv = convByStaffId.get(member.id);
        const isPending = openStaffConv.isPending && openStaffConv.variables === member.id;
        return (
          <button
            key={member.id}
            disabled={openStaffConv.isPending}
            onClick={() => openStaffConv.mutate(member.id)}
            className="w-full bg-card border border-card-border rounded-2xl p-4 shadow-xs text-left hover:bg-accent transition-colors disabled:opacity-60"
          >
            <div className="flex items-center gap-3">
              <Avatar firstName={member.firstName} lastName={member.lastName} colorIndex={i + 10} />
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-semibold text-sm text-foreground truncate">
                      {member.firstName} {member.lastName}
                    </span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${roleColor(member.role)}`}>
                      {roleLabel(member.role, t)}
                    </span>
                  </div>
                  {conv && <span className="text-xs text-muted-foreground shrink-0">{fmtTimestamp(conv.lastMessageAt)}</span>}
                </div>
                {member.classroomName && (
                  <div className="text-[11px] text-muted-foreground mt-0.5">{member.classroomName}</div>
                )}
                <p className="text-sm text-muted-foreground truncate mt-0.5">
                  {isPending ? "…" : (conv ? (conv.lastMessage ?? t("messages.start_conversation")) : t("messages.start_conversation"))}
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
