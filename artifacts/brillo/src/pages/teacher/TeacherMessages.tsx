import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { fmtTimestamp } from "@/lib/fmt";
import { Avatar } from "@/components/Avatar";
import { Send, PenSquare, Users } from "lucide-react";
import { EmptyState } from "@/components/EmptyState";
import { BottomSheet } from "@/components/BottomSheet";
import { FAB } from "@/components/FAB";
import { toast } from "@/hooks/use-toast";
import { useI18n } from "@/lib/i18n";
import { useRole } from "@/lib/role";

const STAFF_IDS: Record<string, number> = { elevated_teacher: 3 };
const CLASSROOM_IDS: Record<string, number> = { elevated_teacher: 3 };

/* ── Types ─────────────────────────────────────────────────────────── */

type Participant = { id: number; type: string; name: string };

type ConversationSummary = {
  id: number;
  studentId: number;
  studentName: string;
  lastMessage: string | null;
  lastMessageAt: string;
  unreadCount: number;
  participants: Participant[];
};

type ConvMessage = {
  id: number;
  conversationId: number;
  senderId: number;
  senderType: string;
  senderName: string;
  content: string;
  sentAt: string;
};

type ClassroomStudent = {
  studentId: number;
  studentFirstName: string;
  studentLastName: string;
  parents: { id: number; firstName: string; lastName: string; relationship: string | null }[];
};

/* ── Main page ────────────────────────────────────────────────────── */

export default function TeacherMessages() {
  const { t } = useI18n();
  const { role } = useRole();
  const staffId = STAFF_IDS[role] ?? 3;
  const classroomId = CLASSROOM_IDS[role] ?? 3;
  const [activeConv, setActiveConv] = useState<ConversationSummary | null>(null);
  const [composing, setComposing] = useState(false);
  const qc = useQueryClient();

  const { data: conversations, isLoading } = useQuery({
    queryKey: ["/api/conversations", staffId, "staff"],
    queryFn: async () => {
      const res = await fetch(`/api/conversations?userId=${staffId}&userType=staff`);
      return res.json() as Promise<ConversationSummary[]>;
    },
    refetchInterval: 10000,
  });

  function openConversation(conv: ConversationSummary) {
    setComposing(false);
    setActiveConv(conv);
  }

  const createConversation = useMutation({
    mutationFn: async ({ studentId }: { studentId: number }) => {
      const res = await fetch("/api/conversations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ staffId, studentId }),
      });
      if (!res.ok) throw new Error("Failed");
      return res.json() as Promise<{ id: number; existing: boolean }>;
    },
    onSuccess: async (data) => {
      setComposing(false);
      await qc.invalidateQueries({ queryKey: ["/api/conversations", staffId, "staff"] });
      const fresh = await fetch(`/api/conversations?userId=${staffId}&userType=staff`).then((r) => r.json()) as ConversationSummary[];
      const conv = fresh.find((c) => c.id === data.id);
      if (conv) setActiveConv(conv);
    },
    onError: () => toast({ title: t("messages.toast_failed"), variant: "destructive" }),
  });

  if (activeConv) {
    return (
      <ConversationView
        conversation={activeConv}
        senderId={staffId}
        senderType="staff"
        onBack={() => { setActiveConv(null); qc.invalidateQueries({ queryKey: ["/api/conversations", staffId, "staff"] }); }}
      />
    );
  }

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="px-4 md:px-6 py-4 md:py-6 max-w-4xl">
        <h2 className="text-xs font-bold text-primary uppercase tracking-wider mb-3">
          {t("messages.title")}
        </h2>

        {isLoading ? (
          <div className="space-y-3">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="bg-card border border-card-border rounded-2xl p-4 animate-pulse h-16" />
            ))}
          </div>
        ) : conversations && conversations.length > 0 ? (
          <div className="space-y-2">
            {conversations.map((conv, i) => {
              const parents = conv.participants.filter((p) => p.type === "parent");
              const parentNames = parents.map((p) => p.name).join(", ");
              return (
                <button
                  key={conv.id}
                  onClick={() => openConversation(conv)}
                  className="w-full bg-card border border-card-border rounded-2xl p-4 shadow-xs text-left hover:bg-accent transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <Avatar
                      firstName={conv.studentName.split(" ")[0] ?? "?"}
                      lastName={conv.studentName.split(" ")[1] ?? "?"}
                      colorIndex={i}
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5">
                          <span className="font-semibold text-sm text-foreground">{conv.studentName}</span>
                          <Users className="w-3 h-3 text-muted-foreground" />
                        </div>
                        <span className="text-xs text-muted-foreground">{fmtTimestamp(conv.lastMessageAt)}</span>
                      </div>
                      {parentNames && (
                        <div className="text-[11px] text-muted-foreground truncate">{parentNames}</div>
                      )}
                      <p className="text-sm text-muted-foreground truncate mt-0.5">
                        {conv.lastMessage ?? t("messages.start_conversation")}
                      </p>
                    </div>
                    {conv.unreadCount > 0 && (
                      <span className="bg-primary text-primary-foreground text-xs w-5 h-5 rounded-full flex items-center justify-center font-semibold shrink-0">
                        {conv.unreadCount > 9 ? "9+" : conv.unreadCount}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        ) : (
          <EmptyState type="messages" message={t("messages.no_messages")} />
        )}
      </div>

      {/* Compose sheet — student picker */}
      <BottomSheet
        open={composing}
        onOpenChange={setComposing}
        title={t("messages.select_student")}
      >
        <StudentPickerSheet
          classroomId={classroomId}
          existingConversations={conversations ?? []}
          onSelect={(studentId) => createConversation.mutate({ studentId })}
          isPending={createConversation.isPending}
        />
      </BottomSheet>

      <FAB
        onClick={() => setComposing(true)}
        icon={<PenSquare className="w-5 h-5" />}
        label={t("messages.compose_btn")}
      />
    </div>
  );
}

/* ── Student picker for compose ────────────────────────────────────── */

function StudentPickerSheet({ classroomId, existingConversations, onSelect, isPending }: {
  classroomId: number;
  existingConversations: ConversationSummary[];
  onSelect: (studentId: number) => void;
  isPending: boolean;
}) {
  const { t } = useI18n();
  const existingStudentIds = new Set(existingConversations.map((c) => c.studentId));

  const { data: contacts, isLoading } = useQuery({
    queryKey: ["/api/classroom/contacts", classroomId],
    queryFn: async () => {
      const res = await fetch(`/api/classroom/${classroomId}/contacts`);
      return res.json() as Promise<ClassroomStudent[]>;
    },
  });

  if (isLoading) {
    return (
      <div className="space-y-3 py-2">
        {[...Array(3)].map((_, i) => (
          <div key={i} className="bg-muted rounded-2xl h-14 animate-pulse" />
        ))}
      </div>
    );
  }

  if (!contacts || contacts.length === 0) {
    return <p className="text-sm text-muted-foreground text-center py-4">{t("messages.no_contacts")}</p>;
  }

  return (
    <div className="space-y-2 max-h-80 overflow-y-auto">
      {contacts.map((student, i) => {
        const hasConv = existingStudentIds.has(student.studentId);
        const parentNames = student.parents.map((p) => `${p.firstName} ${p.lastName}`).join(", ");
        return (
          <button
            key={student.studentId}
            onClick={() => !isPending && onSelect(student.studentId)}
            disabled={isPending}
            className="w-full flex items-center gap-3 bg-card border border-card-border rounded-xl px-3 py-3 hover:bg-accent transition-colors text-left disabled:opacity-60"
          >
            <Avatar
              firstName={student.studentFirstName}
              lastName={student.studentLastName}
              size="sm"
              colorIndex={student.studentId}
            />
            <div className="flex-1 min-w-0">
              <div className="text-sm font-semibold text-foreground">
                {student.studentFirstName} {student.studentLastName}
              </div>
              {parentNames && (
                <div className="text-[11px] text-muted-foreground truncate">{parentNames}</div>
              )}
            </div>
            {hasConv && (
              <span className="text-[10px] font-semibold text-secondary bg-secondary/15 px-2 py-0.5 rounded-full shrink-0">
                {t("messages.existing")}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

/* ── Conversation (group thread) view ──────────────────────────────── */

function ConversationView({ conversation, senderId, senderType, onBack }: {
  conversation: ConversationSummary;
  senderId: number;
  senderType: string;
  onBack: () => void;
}) {
  const { t } = useI18n();
  const [text, setText] = useState("");
  const qc = useQueryClient();

  const parents = conversation.participants.filter((p) => p.type === "parent");
  const parentNames = parents.map((p) => p.name).join(", ");

  const { data: messages } = useQuery({
    queryKey: ["/api/conversations/messages", conversation.id],
    queryFn: async () => {
      await fetch(`/api/conversations/${conversation.id}/read?userId=${senderId}&userType=${senderType}`, { method: "PATCH" });
      const res = await fetch(`/api/conversations/${conversation.id}/messages`);
      return res.json() as Promise<ConvMessage[]>;
    },
    refetchInterval: 5000,
  });

  const send = useMutation({
    mutationFn: async (content: string) => {
      const res = await fetch(`/api/conversations/${conversation.id}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ senderId, senderType, content }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error((err as any).error ?? "Failed to send");
      }
    },
    onSuccess: () => {
      setText("");
      qc.invalidateQueries({ queryKey: ["/api/conversations/messages", conversation.id] });
    },
    onError: (e: any) =>
      toast({ title: e?.message ?? t("messages.toast_failed"), variant: "destructive" }),
  });

  return (
    <div className="flex flex-col flex-1 overflow-hidden h-full">
      {/* Header */}
      <div className="flex items-center gap-3 px-4 py-3 border-b border-border shrink-0">
        <button onClick={onBack} className="text-primary text-sm font-medium">{t("common.back")}</button>
        <div className="flex-1 text-center min-w-0">
          <div className="font-semibold text-sm text-foreground truncate">
            {t("messages.about")} {conversation.studentName}
          </div>
          <div className="flex items-center justify-center gap-1 mt-0.5">
            <Users className="w-3 h-3 text-muted-foreground" />
            <span className="text-[11px] text-muted-foreground truncate">{parentNames}</span>
          </div>
        </div>
        <div className="w-10 shrink-0" />
      </div>

      {/* Bubbles */}
      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
        {messages && messages.length === 0 && (
          <p className="text-sm text-muted-foreground text-center py-8">{t("messages.start_thread")}</p>
        )}
        {messages?.map((msg) => {
          const isMe = msg.senderId === senderId && msg.senderType === senderType;
          return (
            <div key={msg.id} className={`flex flex-col ${isMe ? "items-end" : "items-start"}`}>
              {!isMe && (
                <span className="text-[10px] text-muted-foreground font-medium mb-0.5 px-1">{msg.senderName}</span>
              )}
              <div
                className={`max-w-[75%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed ${
                  isMe
                    ? "bg-primary text-primary-foreground rounded-br-sm"
                    : "bg-muted text-foreground rounded-bl-sm"
                }`}
              >
                {msg.content}
                <div className={`text-xs mt-1 ${isMe ? "text-primary-foreground/70" : "text-muted-foreground"}`}>
                  {fmtTimestamp(msg.sentAt)}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Input bar */}
      <div className="px-4 pb-4 pt-2 flex items-end gap-2 shrink-0 border-t border-border">
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={t("messages.placeholder")}
          rows={1}
          className="flex-1 bg-muted border border-border rounded-2xl px-4 py-2.5 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-primary/30"
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && text.trim()) {
              e.preventDefault();
              send.mutate(text.trim());
            }
          }}
        />
        <button
          onClick={() => text.trim() && send.mutate(text.trim())}
          disabled={!text.trim() || send.isPending}
          className="w-9 h-9 bg-primary text-primary-foreground rounded-full flex items-center justify-center disabled:opacity-40 shrink-0"
        >
          <Send className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
