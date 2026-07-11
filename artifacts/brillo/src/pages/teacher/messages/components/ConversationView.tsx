import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useI18n } from "@/lib/i18n";
import { fmtTimestamp } from "@/lib/fmt";
import { toast } from "@/hooks/use-toast";
import { Send, ShieldCheck, GraduationCap } from "lucide-react";
import type { Conversation, ConversationMessage } from "@workspace/api-client-react";
import { LEAD_TEACHER_NAME } from "../constants";

export function ConversationView({ conversation, senderId, senderType, isElevatedTeacher, onBack }: {
  conversation: Conversation;
  senderId: number;
  senderType: string;
  isElevatedTeacher?: boolean;
  onBack: () => void;
}) {
  const { t }  = useI18n();
  const qc     = useQueryClient();
  const [text, setText] = useState("");

  const isStaffDirect = conversation.staffGroup === "staff_direct";
  const isStaffAdmin  = conversation.staffGroup === "staff_admin";
  const otherStaff    = conversation.participants.filter((p) => p.type === "staff" && p.id !== senderId);

  let headerTitle = "";
  let headerSub   = "";
  if (isStaffDirect) {
    headerTitle = otherStaff[0]?.name ?? LEAD_TEACHER_NAME;
    headerSub   = isElevatedTeacher ? t("messages.role_teacher") : t("messages.role_lead_teacher");
  } else {
    headerTitle = t("messages.administration");
    headerSub   = otherStaff.map((s) => s.name.split(" ")[0]).join(", ");
  }

  const { data: messages } = useQuery({
    queryKey: ["/api/conversations/messages", conversation.id],
    queryFn: async () => {
      await fetch(`/api/conversations/${conversation.id}/read?userId=${senderId}&userType=${senderType}`, { method: "PATCH" });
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
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error((err as { error?: string }).error ?? "Failed to send");
      }
    },
    onSuccess: () => {
      setText("");
      qc.invalidateQueries({ queryKey: ["/api/conversations/messages", conversation.id] });
      qc.invalidateQueries({ queryKey: ["/api/conversations", senderId, senderType] });
    },
    onError: (e: Error) => toast({ title: e?.message ?? t("messages.toast_failed"), variant: "destructive" }),
  });

  return (
    <div className="flex flex-col flex-1 overflow-hidden h-full">
      <div className="flex items-center gap-3 px-4 py-3 border-b border-border shrink-0">
        <button onClick={onBack} className="text-primary text-sm font-medium">{t("common.back")}</button>
        <div className="flex-1 text-center min-w-0">
          <div className="flex items-center justify-center gap-1.5">
            {isStaffAdmin  && <ShieldCheck    className="w-3.5 h-3.5 text-amber-600 shrink-0" />}
            {isStaffDirect && <GraduationCap  className="w-3.5 h-3.5 text-secondary shrink-0" />}
            <span className="font-semibold text-sm text-foreground truncate">{headerTitle}</span>
          </div>
          {headerSub && <div className="text-[11px] text-muted-foreground mt-0.5 truncate">{headerSub}</div>}
        </div>
        <div className="w-10 shrink-0" />
      </div>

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
                isMe ? "bg-primary text-primary-foreground rounded-br-sm" : "bg-muted text-foreground rounded-bl-sm"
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
