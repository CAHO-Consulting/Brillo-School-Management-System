import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { fmtTimestamp } from "@/lib/fmt";
import { Avatar } from "@/components/Avatar";
import { Send, Users, ShieldCheck } from "lucide-react";
import { EmptyState } from "@/components/EmptyState";
import { toast } from "@/hooks/use-toast";
import { useI18n } from "@/lib/i18n";

const PARENT_ID = 1;
const PARENT_TYPE = "parent";

/* ── Types ─────────────────────────────────────────────────────────── */

type Participant = { id: number; type: string; name: string };

type ConversationSummary = {
  id: number;
  studentId: number;
  studentName: string;
  staffGroup: string; // 'teacher' | 'admin'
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

type StudentInfo = {
  id: number;
  firstName: string;
  lastName: string;
  classroomName: string | null;
};

/* ── Main page ────────────────────────────────────────────────────── */

export default function ParentMessages() {
  const { t } = useI18n();
  const qc = useQueryClient();
  const [activeConv, setActiveConv] = useState<ConversationSummary | null>(null);

  const { data: conversations, isLoading } = useQuery({
    queryKey: ["/api/conversations", PARENT_ID, PARENT_TYPE],
    queryFn: async () => {
      const res = await fetch(`/api/conversations?userId=${PARENT_ID}&userType=${PARENT_TYPE}`);
      return res.json() as Promise<ConversationSummary[]>;
    },
    refetchInterval: 10000,
  });

  const { data: myStudents } = useQuery({
    queryKey: ["/api/parents/students", PARENT_ID],
    queryFn: async () => {
      const res = await fetch(`/api/parents/${PARENT_ID}/students`);
      return res.json() as Promise<StudentInfo[]>;
    },
  });

  // Map: studentId → { teacher, admin } conversations
  const convMap = useMemo(() => {
    const m = new Map<number, { teacher?: ConversationSummary; admin?: ConversationSummary }>();
    for (const conv of conversations ?? []) {
      const entry = m.get(conv.studentId) ?? {};
      if (conv.staffGroup === "teacher") entry.teacher = conv;
      else if (conv.staffGroup === "admin") entry.admin = conv;
      m.set(conv.studentId, entry);
    }
    return m;
  }, [conversations]);

  const initAdminConv = useMutation({
    mutationFn: async (studentId: number) => {
      const res = await fetch("/api/conversations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ parentId: PARENT_ID, studentId }),
      });
      if (!res.ok) throw new Error("Failed");
      return res.json() as Promise<{ id: number; existing: boolean }>;
    },
    onSuccess: async (data) => {
      await qc.invalidateQueries({ queryKey: ["/api/conversations", PARENT_ID, PARENT_TYPE] });
      const fresh = await fetch(`/api/conversations?userId=${PARENT_ID}&userType=${PARENT_TYPE}`).then(r => r.json()) as ConversationSummary[];
      const conv = fresh.find(c => c.id === data.id);
      if (conv) setActiveConv(conv);
    },
    onError: () => toast({ title: t("messages.toast_failed"), variant: "destructive" }),
  });

  if (activeConv) {
    return (
      <ConversationView
        conversation={activeConv}
        senderId={PARENT_ID}
        senderType={PARENT_TYPE}
        onBack={() => {
          setActiveConv(null);
          qc.invalidateQueries({ queryKey: ["/api/conversations", PARENT_ID, PARENT_TYPE] });
        }}
      />
    );
  }

  const isEmpty = !isLoading && (!conversations || conversations.length === 0) && (!myStudents || myStudents.length === 0);

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="px-4 md:px-6 py-4 md:py-6 max-w-4xl">
        <h2 className="text-xs font-bold text-primary uppercase tracking-wider mb-3">
          {t("messages.title")}
        </h2>

        {isLoading ? (
          <div className="space-y-3">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="bg-card border border-card-border rounded-2xl p-4 animate-pulse h-20" />
            ))}
          </div>
        ) : isEmpty ? (
          <EmptyState type="messages" message={t("messages.no_messages")} />
        ) : (
          <div className="space-y-2">
            {(myStudents ?? []).map((student, si) => {
              const entry = convMap.get(student.id) ?? {};

              return (
                <div key={student.id}>
                  {/* Teacher thread */}
                  {entry.teacher && (
                    <TeacherConvCard
                      conv={entry.teacher}
                      colorIndex={si * 2}
                      onClick={() => setActiveConv(entry.teacher!)}
                    />
                  )}

                  {/* Admin thread — show existing or an initiate button */}
                  {entry.admin ? (
                    <AdminConvCard
                      conv={entry.admin}
                      colorIndex={si * 2 + 1}
                      onClick={() => setActiveConv(entry.admin!)}
                    />
                  ) : (
                    <InitiateAdminCard
                      studentName={`${student.firstName} ${student.lastName}`}
                      isPending={initAdminConv.isPending}
                      onClick={() => initAdminConv.mutate(student.id)}
                    />
                  )}
                </div>
              );
            })}

            {/* Any conversations for students not in myStudents list (edge case) */}
            {(conversations ?? [])
              .filter(conv => !(myStudents ?? []).some(s => s.id === conv.studentId))
              .map((conv, i) => conv.staffGroup === "teacher" ? (
                <TeacherConvCard key={conv.id} conv={conv} colorIndex={i + 20} onClick={() => setActiveConv(conv)} />
              ) : (
                <AdminConvCard key={conv.id} conv={conv} colorIndex={i + 20} onClick={() => setActiveConv(conv)} />
              ))
            }
          </div>
        )}
      </div>
    </div>
  );
}

/* ── Teacher conversation card ───────────────────────────────────── */

function TeacherConvCard({ conv, colorIndex, onClick }: {
  conv: ConversationSummary;
  colorIndex: number;
  onClick: () => void;
}) {
  const { t } = useI18n();
  const teacher = conv.participants.find((p) => p.type === "staff");
  const otherParents = conv.participants.filter(
    (p) => p.type === "parent" && p.id !== PARENT_ID,
  );

  return (
    <button
      onClick={onClick}
      className="w-full bg-card border border-card-border rounded-2xl p-4 shadow-xs text-left hover:bg-accent transition-colors mb-2"
    >
      <div className="flex items-center gap-3">
        <Avatar
          firstName={teacher?.name.split(" ")[0] ?? "?"}
          lastName={teacher?.name.split(" ")[1] ?? "?"}
          colorIndex={colorIndex}
        />
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="font-semibold text-sm text-foreground truncate">
                {teacher?.name ?? t("messages.role_lead_teacher")}
              </span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 bg-secondary/15 text-secondary">
                {t("messages.role_lead_teacher")}
              </span>
            </div>
            <span className="text-xs text-muted-foreground shrink-0">{fmtTimestamp(conv.lastMessageAt)}</span>
          </div>

          <div className="flex items-center gap-1 mt-0.5">
            <span className="text-[11px] text-muted-foreground">{t("messages.re_student", { name: conv.studentName })}</span>
            {otherParents.length > 0 && (
              <>
                <span className="text-[11px] text-muted-foreground">·</span>
                <Users className="w-2.5 h-2.5 text-muted-foreground" />
                <span className="text-[11px] text-muted-foreground truncate">
                  {otherParents.map((p) => p.name.split(" ")[0]).join(", ")}
                </span>
              </>
            )}
          </div>
          <p className="text-sm text-muted-foreground truncate mt-1">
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
}

/* ── Admin conversation card ─────────────────────────────────────── */

function AdminConvCard({ conv, onClick }: {
  conv: ConversationSummary;
  colorIndex: number;
  onClick: () => void;
}) {
  const { t } = useI18n();
  const adminStaff = conv.participants.filter((p) => p.type === "staff");
  const otherParents = conv.participants.filter((p) => p.type === "parent" && p.id !== PARENT_ID);

  return (
    <button
      onClick={onClick}
      className="w-full bg-card border border-card-border rounded-2xl p-4 shadow-xs text-left hover:bg-accent transition-colors mb-2"
    >
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-full bg-amber-100 flex items-center justify-center shrink-0">
          <ShieldCheck className="w-5 h-5 text-amber-700" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="font-semibold text-sm text-foreground">{t("messages.administration")}</span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 bg-amber-100 text-amber-700">
                {t("messages.role_admin")}
              </span>
            </div>
            <span className="text-xs text-muted-foreground shrink-0">{fmtTimestamp(conv.lastMessageAt)}</span>
          </div>

          <div className="flex items-center gap-1 mt-0.5">
            <span className="text-[11px] text-muted-foreground">{t("messages.re_student", { name: conv.studentName })}</span>
            {otherParents.length > 0 && (
              <>
                <span className="text-[11px] text-muted-foreground">·</span>
                <Users className="w-2.5 h-2.5 text-muted-foreground" />
                <span className="text-[11px] text-muted-foreground truncate">
                  {otherParents.map((p) => p.name.split(" ")[0]).join(", ")}
                </span>
              </>
            )}
          </div>

          <p className="text-sm text-muted-foreground truncate mt-1">
            {conv.lastMessage ?? t("messages.start_conversation")}
            {adminStaff.length > 0 && (
              <span className="text-[10px] text-muted-foreground ml-1">
                · {adminStaff.map((s) => s.name.split(" ")[0]).join(", ")}
              </span>
            )}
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
}

/* ── Initiate admin conversation button ──────────────────────────── */

function InitiateAdminCard({ studentName, isPending, onClick }: {
  studentName: string;
  isPending: boolean;
  onClick: () => void;
}) {
  const { t } = useI18n();

  return (
    <button
      onClick={onClick}
      disabled={isPending}
      className="w-full bg-card border border-dashed border-amber-300 rounded-2xl p-4 shadow-xs text-left hover:bg-amber-50/50 transition-colors mb-2 disabled:opacity-60"
    >
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-full bg-amber-50 border border-amber-200 flex items-center justify-center shrink-0">
          <ShieldCheck className="w-5 h-5 text-amber-400" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="font-semibold text-sm text-foreground">{t("messages.administration")}</span>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-700">
              {t("messages.role_admin")}
            </span>
          </div>
          <p className="text-sm text-muted-foreground mt-0.5">
            {t("messages.re_student", { name: studentName })}
          </p>
          <p className="text-xs text-amber-600 font-medium mt-0.5">{t("messages.start_admin_thread")}</p>
        </div>
      </div>
    </button>
  );
}

/* ── Shared conversation view (teacher OR admin group) ───────────── */

function ConversationView({ conversation, senderId, senderType, onBack }: {
  conversation: ConversationSummary;
  senderId: number;
  senderType: string;
  onBack: () => void;
}) {
  const { t } = useI18n();
  const [text, setText] = useState("");
  const qc = useQueryClient();

  const isAdmin = conversation.staffGroup === "admin";
  const staffParticipants = conversation.participants.filter((p) => p.type === "staff");
  const otherParents = conversation.participants.filter((p) => p.type === "parent" && p.id !== senderId);

  const headerTitle = isAdmin
    ? t("messages.administration")
    : (staffParticipants[0]?.name ?? t("messages.role_lead_teacher"));

  const headerSub = [
    t("messages.re_student", { name: conversation.studentName }),
    ...otherParents.map((p) => p.name.split(" ")[0]),
  ].join(" · ");

  const { data: messages } = useQuery({
    queryKey: ["/api/conversations/messages", conversation.id],
    queryFn: async () => {
      await fetch(
        `/api/conversations/${conversation.id}/read?userId=${senderId}&userType=${senderType}`,
        { method: "PATCH" },
      );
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
      if (!res.ok) throw new Error("Failed to send");
    },
    onSuccess: () => {
      setText("");
      qc.invalidateQueries({ queryKey: ["/api/conversations/messages", conversation.id] });
      qc.invalidateQueries({ queryKey: ["/api/conversations", senderId, senderType] });
    },
    onError: () => toast({ title: t("messages.toast_failed"), variant: "destructive" }),
  });

  return (
    <div className="flex flex-col flex-1 overflow-hidden h-full">
      {/* Header */}
      <div className="flex items-center gap-3 px-4 py-3 border-b border-border shrink-0">
        <button onClick={onBack} className="text-primary text-sm font-medium">{t("common.back")}</button>
        <div className="flex-1 text-center min-w-0">
          <div className="flex items-center justify-center gap-1.5">
            {isAdmin && <ShieldCheck className="w-3.5 h-3.5 text-amber-600 shrink-0" />}
            <span className="font-semibold text-sm text-foreground truncate">{headerTitle}</span>
          </div>
          <div className="flex items-center justify-center gap-1 mt-0.5">
            <span className={`text-[11px] font-medium ${isAdmin ? "text-amber-600" : "text-secondary"}`}>
              {headerSub}
            </span>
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
              <div className={`max-w-[75%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed ${
                isMe
                  ? "bg-primary text-primary-foreground rounded-br-sm"
                  : "bg-muted text-foreground rounded-bl-sm"
              }`}>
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
