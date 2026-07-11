import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { fmtTimestamp } from "@/lib/fmt";
import { toast } from "@/hooks/use-toast";
import { useI18n } from "@/lib/i18n";
import { Send, Users } from "lucide-react";
import type { Conversation, ConversationMessage } from "@workspace/api-client-react";
import { ADMIN_IDS } from "../constants";
import { roleLabel } from "../helpers";

function resolveHeader(conversation: Conversation, senderId: number, t: (k: string) => string) {
  const adminIdSet = new Set(Object.values(ADMIN_IDS));
  const isStaffAdmin  = conversation.staffGroup === "staff_admin";
  const isStaffDirect = conversation.staffGroup === "staff_direct";

  const parents = conversation.participants.filter((p) => p.type === "parent");

  const nonAdminParticipant = (isStaffAdmin || isStaffDirect)
    ? conversation.participants.find((p) => p.type === "staff" && !adminIdSet.has(p.id) && p.id !== senderId)
    : null;
  const otherAdminParticipant = isStaffDirect
    ? conversation.participants.find((p) => p.type === "staff" && p.id !== senderId)
    : null;

  if (isStaffAdmin) {
    return {
      title: nonAdminParticipant?.name ?? t("messages.role_teacher"),
      sub:   roleLabel(nonAdminParticipant?.role ?? "teacher", t),
      showUsersIcon: false,
    };
  }
  if (isStaffDirect) {
    return {
      title: otherAdminParticipant?.name ?? t("messages.tab_staff"),
      sub:   roleLabel(otherAdminParticipant?.role ?? "administrator", t),
      showUsersIcon: false,
    };
  }
  return {
    title: conversation.studentName ?? "",
    sub:   parents.map((p) => p.name).join(", "),
    showUsersIcon: true,
  };
}

export function AdminConversationView({ conversation, senderId, senderType, onBack }: {
  conversation: Conversation;
  senderId: number;
  senderType: string;
  onBack: () => void;
}) {
  const { t } = useI18n();
  const [text, setText] = useState("");
  const qc = useQueryClient();

  const { title, sub, showUsersIcon } = resolveHeader(conversation, senderId, t);

  const { data: messages } = useQuery({
    queryKey: ["/api/conversations/messages", conversation.id],
    queryFn: async () => {
      await fetch(
        `/api/conversations/${conversation.id}/read?userId=${senderId}&userType=${senderType}`,
        { method: "PATCH" },
      );
      const res = await fetch(`/api/conversations/${conversation.id}/messages`);
      return res.json() as Promise<ConversationMessage[]>;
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
          <div className="font-semibold text-sm text-foreground truncate">{title}</div>
          {sub && (
            <div className="flex items-center justify-center gap-1 mt-0.5">
              {showUsersIcon && <Users className="w-3 h-3 text-muted-foreground" />}
              <span className="text-[11px] text-muted-foreground truncate">{sub}</span>
            </div>
          )}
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
