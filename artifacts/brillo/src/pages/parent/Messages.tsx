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

type Contact = {
  id: number;
  firstName: string;
  lastName: string;
  role: string;
  classroomName: string | null;
};

type Thread = {
  recipientId: number;
  recipientType: string;
  recipientName: string;
  lastMessage: string;
  lastMessageAt: string;
  unreadCount: number;
  studentName: string | null;
};

function roleBadgeLabel(role: string, t: (k: string) => string): string {
  if (role === "administrator" || role === "super_admin") return t("messages.role_admin");
  if (role === "elevated_teacher") return t("messages.role_lead_teacher");
  return t("messages.role_teacher");
}

function roleBadgeColor(role: string): string {
  if (role === "administrator" || role === "super_admin") return "bg-amber-100 text-amber-700";
  return "bg-secondary/15 text-secondary";
}

export default function ParentMessages() {
  const { t } = useI18n();
  const [activeContact, setActiveContact] = useState<{ contact: Contact; thread: Thread | null } | null>(null);

  const { data: contacts, isLoading: contactsLoading } = useQuery({
    queryKey: ["/api/parents/staff-contacts", PARENT_ID],
    queryFn: async () => {
      const res = await fetch(`/api/parents/${PARENT_ID}/staff-contacts`);
      return res.json() as Promise<Contact[]>;
    },
  });

  const { data: threads } = useQuery({
    queryKey: ["/api/messages/threads", PARENT_ID, PARENT_TYPE],
    queryFn: async () => {
      const res = await fetch(`/api/messages/${PARENT_ID}?userType=${PARENT_TYPE}`);
      return res.json() as Promise<Thread[]>;
    },
    refetchInterval: 10000,
  });

  if (activeContact) {
    return (
      <ThreadView
        contact={activeContact.contact}
        thread={activeContact.thread}
        senderId={PARENT_ID}
        senderType={PARENT_TYPE}
        onBack={() => setActiveContact(null)}
      />
    );
  }

  const threadMap = new Map<number, Thread>();
  threads?.forEach((th) => threadMap.set(th.recipientId, th));

  const isLoading = contactsLoading;

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="px-4 md:px-6 py-4 md:py-6 max-w-4xl">
        <h2 className="text-xs font-bold text-primary uppercase tracking-wider mb-3">
          {t("messages.title")}
        </h2>

        {isLoading ? (
          <div className="space-y-3">
            {[...Array(2)].map((_, i) => (
              <div key={i} className="bg-card border border-card-border rounded-2xl p-4 animate-pulse h-20" />
            ))}
          </div>
        ) : contacts && contacts.length > 0 ? (
          <div className="space-y-2">
            {contacts.map((contact, i) => {
              const thread = threadMap.get(contact.id) ?? null;
              const name = `${contact.firstName} ${contact.lastName}`;
              const badge = roleBadgeLabel(contact.role, t);
              const badgeColor = roleBadgeColor(contact.role);

              return (
                <button
                  key={contact.id}
                  onClick={() => setActiveContact({ contact, thread })}
                  className="w-full bg-card border border-card-border rounded-2xl p-4 shadow-xs text-left hover:bg-accent transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <Avatar
                      firstName={contact.firstName}
                      lastName={contact.lastName}
                      colorIndex={i}
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="font-semibold text-sm text-foreground truncate">{name}</span>
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${badgeColor}`}>
                            {badge}
                          </span>
                        </div>
                        {thread && (
                          <span className="text-xs text-muted-foreground shrink-0">
                            {fmtTimestamp(thread.lastMessageAt)}
                          </span>
                        )}
                      </div>

                      {contact.classroomName && (
                        <div className="text-[11px] text-muted-foreground mt-0.5">{contact.classroomName}</div>
                      )}

                      <p className="text-sm text-muted-foreground truncate mt-1">
                        {thread ? thread.lastMessage : t("messages.start_conversation")}
                      </p>
                    </div>

                    {thread && thread.unreadCount > 0 && (
                      <span className="bg-primary text-primary-foreground text-xs w-5 h-5 rounded-full flex items-center justify-center font-semibold shrink-0">
                        {thread.unreadCount}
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
    </div>
  );
}

/* ── Thread view ───────────────────────────────────────────────────── */

function ThreadView({ contact, thread, senderId, senderType, onBack }: {
  contact: Contact;
  thread: Thread | null;
  senderId: number;
  senderType: string;
  onBack: () => void;
}) {
  const { t } = useI18n();
  const [text, setText] = useState("");
  const qc = useQueryClient();

  const partnerId = contact.id;
  const partnerType = "staff";
  const partnerName = `${contact.firstName} ${contact.lastName}`;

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
      qc.invalidateQueries({ queryKey: ["/api/messages/threads", senderId, senderType] });
    },
    onError: () => toast({ title: t("messages.toast_failed"), variant: "destructive" }),
  });

  const badge = roleBadgeLabel(contact.role, t);
  const badgeColor = roleBadgeColor(contact.role);

  return (
    <div className="flex flex-col flex-1 overflow-hidden h-full">
      {/* Header */}
      <div className="flex items-center gap-3 px-4 py-3 border-b border-border shrink-0">
        <button onClick={onBack} className="text-primary text-sm font-medium">{t("common.back")}</button>
        <div className="flex-1 text-center min-w-0">
          <div className="font-semibold text-sm text-foreground truncate">{partnerName}</div>
          <div className="flex items-center justify-center gap-1.5 mt-0.5">
            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${badgeColor}`}>{badge}</span>
            {contact.classroomName && (
              <span className="text-[11px] text-muted-foreground">{contact.classroomName}</span>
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
