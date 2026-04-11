import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { fmtTimestamp } from "@/lib/fmt";
import { Avatar } from "@/components/Avatar";
import { Send, Users } from "lucide-react";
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

type AdminThread = {
  recipientId: number;
  recipientType: string;
  recipientName: string;
  lastMessage: string;
  lastMessageAt: string;
  unreadCount: number;
};

/* ── Main page ────────────────────────────────────────────────────── */

export default function ParentMessages() {
  const { t } = useI18n();
  const [activeConv, setActiveConv] = useState<ConversationSummary | null>(null);
  const [activeAdmin, setActiveAdmin] = useState<{ recipientId: number; recipientName: string } | null>(null);

  // Group conversations (teacher ↔ parents)
  const { data: conversations, isLoading: convsLoading } = useQuery({
    queryKey: ["/api/conversations", PARENT_ID, PARENT_TYPE],
    queryFn: async () => {
      const res = await fetch(`/api/conversations?userId=${PARENT_ID}&userType=${PARENT_TYPE}`);
      return res.json() as Promise<ConversationSummary[]>;
    },
    refetchInterval: 10000,
  });

  // Admin contacts (old direct-message system)
  const { data: rawContacts } = useQuery({
    queryKey: ["/api/parents/staff-contacts", PARENT_ID],
    queryFn: async () => {
      const res = await fetch(`/api/parents/${PARENT_ID}/staff-contacts`);
      return res.json() as Promise<{ id: number; firstName: string; lastName: string; role: string; classroomName: string | null }[]>;
    },
  });

  const { data: adminThreads } = useQuery({
    queryKey: ["/api/messages/threads", PARENT_ID, PARENT_TYPE],
    queryFn: async () => {
      const res = await fetch(`/api/messages/${PARENT_ID}?userType=${PARENT_TYPE}`);
      return res.json() as Promise<AdminThread[]>;
    },
    refetchInterval: 10000,
  });

  const admins = (rawContacts ?? []).filter(
    (c) => c.role === "administrator" || c.role === "super_admin"
  );
  const adminThread = admins.length > 0
    ? adminThreads?.find((th) => admins.some((a) => a.id === th.recipientId)) ?? null
    : null;

  if (activeConv) {
    return (
      <GroupConversationView
        conversation={activeConv}
        senderId={PARENT_ID}
        senderType={PARENT_TYPE}
        onBack={() => setActiveConv(null)}
      />
    );
  }

  if (activeAdmin) {
    return (
      <AdminThreadView
        recipientId={activeAdmin.recipientId}
        recipientName={activeAdmin.recipientName}
        senderId={PARENT_ID}
        senderType={PARENT_TYPE}
        onBack={() => setActiveAdmin(null)}
      />
    );
  }

  const isEmpty = !convsLoading && (!conversations || conversations.length === 0) && admins.length === 0;

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="px-4 md:px-6 py-4 md:py-6 max-w-4xl">
        <h2 className="text-xs font-bold text-primary uppercase tracking-wider mb-3">
          {t("messages.title")}
        </h2>

        {convsLoading ? (
          <div className="space-y-3">
            {[...Array(2)].map((_, i) => (
              <div key={i} className="bg-card border border-card-border rounded-2xl p-4 animate-pulse h-20" />
            ))}
          </div>
        ) : isEmpty ? (
          <EmptyState type="messages" message={t("messages.no_messages")} />
        ) : (
          <div className="space-y-2">
            {/* ── Teacher group conversations ── */}
            {conversations?.map((conv, i) => {
              const teacher = conv.participants.find((p) => p.type === "staff");
              const otherParents = conv.participants.filter(
                (p) => p.type === "parent" && p.id !== PARENT_ID
              );
              return (
                <button
                  key={conv.id}
                  onClick={() => setActiveConv(conv)}
                  className="w-full bg-card border border-card-border rounded-2xl p-4 shadow-xs text-left hover:bg-accent transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <Avatar
                      firstName={teacher?.name.split(" ")[0] ?? "?"}
                      lastName={teacher?.name.split(" ")[1] ?? "?"}
                      colorIndex={i}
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
                        <span className="text-xs text-muted-foreground shrink-0">
                          {fmtTimestamp(conv.lastMessageAt)}
                        </span>
                      </div>

                      <div className="flex items-center gap-1 mt-0.5">
                        <span className="text-[11px] text-muted-foreground">
                          {t("messages.re_student", { name: conv.studentName })}
                        </span>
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
            })}

            {/* ── Administration ── */}
            {admins.length > 0 && (
              <button
                onClick={() => setActiveAdmin({ recipientId: admins[0].id, recipientName: t("messages.administration") })}
                className="w-full bg-card border border-card-border rounded-2xl p-4 shadow-xs text-left hover:bg-accent transition-colors"
              >
                <div className="flex items-center gap-3">
                  <Avatar
                    firstName={t("messages.administration")}
                    lastName=""
                    colorIndex={99}
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-semibold text-sm text-foreground">
                          {t("messages.administration")}
                        </span>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 bg-amber-100 text-amber-700">
                          {t("messages.role_admin")}
                        </span>
                      </div>
                      {adminThread && (
                        <span className="text-xs text-muted-foreground shrink-0">
                          {fmtTimestamp(adminThread.lastMessageAt)}
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground truncate mt-1">
                      {adminThread ? adminThread.lastMessage : t("messages.start_conversation")}
                    </p>
                  </div>
                  {(adminThread?.unreadCount ?? 0) > 0 && (
                    <span className="bg-primary text-primary-foreground text-xs w-5 h-5 rounded-full flex items-center justify-center font-semibold shrink-0">
                      {adminThread!.unreadCount > 9 ? "9+" : adminThread!.unreadCount}
                    </span>
                  )}
                </div>
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

/* ── Group conversation view (teacher + parents) ────────────────────── */

function GroupConversationView({ conversation, senderId, senderType, onBack }: {
  conversation: ConversationSummary;
  senderId: number;
  senderType: string;
  onBack: () => void;
}) {
  const { t } = useI18n();
  const [text, setText] = useState("");
  const qc = useQueryClient();

  const teacher = conversation.participants.find((p) => p.type === "staff");
  const otherParents = conversation.participants.filter(
    (p) => p.type === "parent" && p.id !== senderId
  );
  const allOthers = [
    ...(teacher ? [teacher.name] : []),
    ...otherParents.map((p) => p.name),
  ].join(", ");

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
          <div className="font-semibold text-sm text-foreground truncate">
            {teacher?.name ?? t("messages.role_lead_teacher")}
          </div>
          <div className="flex items-center justify-center gap-1 mt-0.5">
            <span className="text-[11px] text-secondary font-medium">
              {t("messages.re_student", { name: conversation.studentName })}
            </span>
            {otherParents.length > 0 && (
              <>
                <span className="text-[11px] text-muted-foreground">·</span>
                <Users className="w-3 h-3 text-muted-foreground" />
                <span className="text-[11px] text-muted-foreground">{allOthers}</span>
              </>
            )}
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

/* ── Admin direct-message thread (old system) ───────────────────────── */

function AdminThreadView({ recipientId, recipientName, senderId, senderType, onBack }: {
  recipientId: number;
  recipientName: string;
  senderId: number;
  senderType: string;
  onBack: () => void;
}) {
  const { t } = useI18n();
  const [text, setText] = useState("");
  const qc = useQueryClient();

  const { data: messages } = useQuery({
    queryKey: ["/api/messages/thread", senderId, recipientId],
    queryFn: async () => {
      const res = await fetch(`/api/messages/thread/${senderId}/${recipientId}?userType=${senderType}`);
      return res.json() as Promise<any[]>;
    },
    refetchInterval: 5000,
  });

  const send = useMutation({
    mutationFn: async (content: string) => {
      const res = await fetch("/api/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ senderId, senderType, recipientId, recipientType: "staff", content }),
      });
      if (!res.ok) throw new Error("Failed to send");
    },
    onSuccess: () => {
      setText("");
      qc.invalidateQueries({ queryKey: ["/api/messages/thread", senderId, recipientId] });
      qc.invalidateQueries({ queryKey: ["/api/messages/threads", senderId, senderType] });
    },
    onError: () => toast({ title: t("messages.toast_failed"), variant: "destructive" }),
  });

  return (
    <div className="flex flex-col flex-1 overflow-hidden h-full">
      {/* Header */}
      <div className="flex items-center gap-3 px-4 py-3 border-b border-border shrink-0">
        <button onClick={onBack} className="text-primary text-sm font-medium">{t("common.back")}</button>
        <div className="flex-1 text-center min-w-0">
          <div className="font-semibold text-sm text-foreground">{recipientName}</div>
          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-700">
            {t("messages.role_admin")}
          </span>
        </div>
        <div className="w-10 shrink-0" />
      </div>

      {/* Bubbles */}
      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
        {messages && messages.length === 0 && (
          <p className="text-sm text-muted-foreground text-center py-8">{t("messages.start_thread")}</p>
        )}
        {messages?.map((msg: any) => {
          const isMe = msg.senderId === senderId && msg.senderType === senderType;
          return (
            <div key={msg.id} className={`flex ${isMe ? "justify-end" : "justify-start"}`}>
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
