import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { fmtTimestamp } from "@/lib/fmt";
import { Avatar } from "@/components/Avatar";
import { Send } from "lucide-react";
import { EmptyState } from "@/components/EmptyState";
import { toast } from "@/hooks/use-toast";
import { useI18n } from "@/lib/i18n";

const PARENT_ID = 1;
const PARENT_TYPE = "parent";

export default function ParentMessages() {
  const { t } = useI18n();
  const [activeThread, setActiveThread] = useState<any | null>(null);

  const { data: threads, isLoading } = useQuery({
    queryKey: ["/api/messages/threads", PARENT_ID],
    queryFn: async () => {
      const res = await fetch(`/api/messages/${PARENT_ID}?userType=${PARENT_TYPE}`);
      return res.json() as Promise<any[]>;
    },
  });

  if (activeThread) {
    return (
      <ThreadView
        thread={activeThread}
        senderId={PARENT_ID}
        senderType={PARENT_TYPE}
        onBack={() => setActiveThread(null)}
      />
    );
  }

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="px-4 md:px-6 py-4 md:py-6 max-w-4xl">
        <h2 className="text-xs font-bold text-primary uppercase tracking-wider mb-3">{t("messages.title")}</h2>
        {isLoading ? (
          <div className="space-y-3">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="bg-card border border-card-border rounded-2xl p-4 animate-pulse h-16" />
            ))}
          </div>
        ) : threads && threads.length > 0 ? (
          <div className="space-y-2">
            {threads.map((thread: any, i: number) => (
              <button
                key={`${thread.recipientId}-${thread.recipientType}`}
                onClick={() => setActiveThread(thread)}
                className="w-full bg-card border border-card-border rounded-2xl p-4 shadow-xs text-left hover:bg-accent transition-colors"
              >
                <div className="flex items-center gap-3">
                  <Avatar
                    firstName={(thread.recipientName?.split(" ")[0]) ?? "?"}
                    lastName={(thread.recipientName?.split(" ")[1]) ?? "?"}
                    colorIndex={i}
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-sm text-foreground">{thread.recipientName}</span>
                      <span className="text-xs text-muted-foreground">{fmtTimestamp(thread.lastMessageAt)}</span>
                    </div>
                    <p className="text-sm text-muted-foreground truncate mt-0.5">{thread.lastMessage}</p>
                  </div>
                  {thread.unreadCount > 0 && (
                    <span className="bg-primary text-primary-foreground text-xs w-5 h-5 rounded-full flex items-center justify-center font-semibold">
                      {thread.unreadCount}
                    </span>
                  )}
                </div>
              </button>
            ))}
          </div>
        ) : (
          <EmptyState type="messages" message={t("messages.no_messages")} />
        )}
      </div>
    </div>
  );
}

function ThreadView({ thread, senderId, senderType, onBack }: {
  thread: any; senderId: number; senderType: string; onBack: () => void;
}) {
  const { t } = useI18n();
  const [text, setText] = useState("");
  const qc = useQueryClient();

  const partnerId = thread.recipientId;
  const partnerType = thread.recipientType;
  const partnerName = thread.recipientName;

  const { data: messages } = useQuery({
    queryKey: ["/api/messages/thread", senderId, partnerId],
    queryFn: async () => {
      const res = await fetch(
        `/api/messages/thread/${senderId}/${partnerId}?userType=${senderType}`
      );
      return res.json() as Promise<any[]>;
    },
    refetchInterval: 5000,
  });

  const send = useMutation({
    mutationFn: async (content: string) => {
      const res = await fetch("/api/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          senderId,
          senderType,
          recipientId: partnerId,
          recipientType: partnerType,
          content,
        }),
      });
      if (!res.ok) throw new Error("Failed to send");
    },
    onSuccess: () => {
      setText("");
      qc.invalidateQueries({ queryKey: ["/api/messages/thread", senderId, partnerId] });
    },
    onError: () => toast({ title: t("messages.toast_failed"), variant: "destructive" }),
  });

  return (
    <div className="flex flex-col flex-1 overflow-hidden h-full">
      <div className="flex items-center gap-3 px-4 py-3 border-b border-border">
        <button onClick={onBack} className="text-primary text-sm font-medium">{t("common.back")}</button>
        <span className="font-semibold text-sm text-foreground flex-1 text-center">{partnerName}</span>
        <div className="w-10" />
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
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

      <div className="px-4 pb-4 pt-2 flex items-end gap-2">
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
          className="w-9 h-9 bg-primary text-primary-foreground rounded-full flex items-center justify-center disabled:opacity-40"
        >
          <Send className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
