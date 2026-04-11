import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { fmtTimestamp } from "@/lib/fmt";
import { Avatar } from "@/components/Avatar";
import { Send, PenSquare } from "lucide-react";
import { EmptyState } from "@/components/EmptyState";
import { BottomSheet } from "@/components/BottomSheet";
import { FAB } from "@/components/FAB";
import { toast } from "@/hooks/use-toast";
import { useI18n } from "@/lib/i18n";

const PARENT_ID = 1;
const PARENT_TYPE = "parent";

type RawContact = {
  id: number;
  firstName: string;
  lastName: string;
  role: string;
  classroomName: string | null;
};

type DisplayContact = {
  id: number;
  displayName: string;
  avatarFirst: string;
  avatarLast: string;
  badgeKey: string;
  badgeColor: string;
  subtitle: string | null;
  allAdminIds?: number[];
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

function buildDisplayContacts(contacts: RawContact[], t: (k: string) => string): DisplayContact[] {
  const result: DisplayContact[] = [];

  const teachers = contacts.filter((c) => c.role === "elevated_teacher");
  const admins = contacts.filter(
    (c) => c.role === "administrator" || c.role === "super_admin"
  );

  for (const tc of teachers) {
    result.push({
      id: tc.id,
      displayName: `${tc.firstName} ${tc.lastName}`,
      avatarFirst: tc.firstName,
      avatarLast: tc.lastName,
      badgeKey: t("messages.role_lead_teacher"),
      badgeColor: "bg-secondary/15 text-secondary",
      subtitle: tc.classroomName,
    });
  }

  if (admins.length > 0) {
    result.push({
      id: admins[0].id,
      displayName: t("messages.administration"),
      avatarFirst: t("messages.administration"),
      avatarLast: "",
      badgeKey: t("messages.role_admin"),
      badgeColor: "bg-amber-100 text-amber-700",
      subtitle: null,
      allAdminIds: admins.map((a) => a.id),
    });
  }

  return result;
}

export default function ParentMessages() {
  const { t } = useI18n();
  const [activeContact, setActiveContact] = useState<DisplayContact | null>(null);
  const [composing, setComposing] = useState(false);

  const { data: rawContacts, isLoading } = useQuery({
    queryKey: ["/api/parents/staff-contacts", PARENT_ID],
    queryFn: async () => {
      const res = await fetch(`/api/parents/${PARENT_ID}/staff-contacts`);
      return res.json() as Promise<RawContact[]>;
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

  const contacts = useMemo(
    () => (rawContacts ? buildDisplayContacts(rawContacts, t) : []),
    [rawContacts, t]
  );

  const threadMap = useMemo(() => {
    const m = new Map<number, Thread>();
    threads?.forEach((th) => m.set(th.recipientId, th));
    return m;
  }, [threads]);

  if (activeContact) {
    return (
      <ThreadView
        contact={activeContact}
        threadMap={threadMap}
        senderId={PARENT_ID}
        senderType={PARENT_TYPE}
        onBack={() => setActiveContact(null)}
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
            {[...Array(2)].map((_, i) => (
              <div key={i} className="bg-card border border-card-border rounded-2xl p-4 animate-pulse h-20" />
            ))}
          </div>
        ) : contacts.length > 0 ? (
          <div className="space-y-2">
            {contacts.map((contact, i) => {
              const thread = threadMap.get(contact.id) ??
                contact.allAdminIds?.map((aid) => threadMap.get(aid)).find(Boolean) ??
                null;

              const totalUnread = contact.allAdminIds
                ? contact.allAdminIds.reduce((sum, aid) => sum + (threadMap.get(aid)?.unreadCount ?? 0), 0)
                : (thread?.unreadCount ?? 0);

              return (
                <button
                  key={contact.id}
                  onClick={() => setActiveContact(contact)}
                  className="w-full bg-card border border-card-border rounded-2xl p-4 shadow-xs text-left hover:bg-accent transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <Avatar
                      firstName={contact.avatarFirst}
                      lastName={contact.avatarLast}
                      colorIndex={i}
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="font-semibold text-sm text-foreground truncate">
                            {contact.displayName}
                          </span>
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${contact.badgeColor}`}>
                            {contact.badgeKey}
                          </span>
                        </div>
                        {thread && (
                          <span className="text-xs text-muted-foreground shrink-0">
                            {fmtTimestamp(thread.lastMessageAt)}
                          </span>
                        )}
                      </div>

                      {contact.subtitle && (
                        <div className="text-[11px] text-muted-foreground mt-0.5">{contact.subtitle}</div>
                      )}

                      <p className="text-sm text-muted-foreground truncate mt-1">
                        {thread ? thread.lastMessage : t("messages.start_conversation")}
                      </p>
                    </div>

                    {totalUnread > 0 && (
                      <span className="bg-primary text-primary-foreground text-xs w-5 h-5 rounded-full flex items-center justify-center font-semibold shrink-0">
                        {totalUnread > 9 ? "9+" : totalUnread}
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

      {/* Contact-picker sheet (opened by FAB) */}
      <BottomSheet
        open={composing}
        onOpenChange={setComposing}
        title={t("messages.compose")}
      >
        <div className="space-y-2">
          {contacts.map((contact, i) => (
            <button
              key={contact.id}
              onClick={() => { setComposing(false); setActiveContact(contact); }}
              className="w-full flex items-center gap-3 bg-card border border-card-border rounded-xl px-4 py-3 hover:bg-accent transition-colors text-left"
            >
              <Avatar
                firstName={contact.avatarFirst}
                lastName={contact.avatarLast}
                size="sm"
                colorIndex={i}
              />
              <div className="flex-1 min-w-0">
                <div className="font-semibold text-sm text-foreground">{contact.displayName}</div>
                {contact.subtitle && (
                  <div className="text-[11px] text-muted-foreground">{contact.subtitle}</div>
                )}
              </div>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${contact.badgeColor}`}>
                {contact.badgeKey}
              </span>
            </button>
          ))}
        </div>
      </BottomSheet>

      <FAB
        onClick={() => setComposing(true)}
        icon={<PenSquare className="w-5 h-5" />}
        label={t("messages.compose_btn")}
      />
    </div>
  );
}

/* ── Thread view ───────────────────────────────────────────────────── */

function ThreadView({ contact, threadMap, senderId, senderType, onBack }: {
  contact: DisplayContact;
  threadMap: Map<number, Thread>;
  senderId: number;
  senderType: string;
  onBack: () => void;
}) {
  const { t } = useI18n();
  const [text, setText] = useState("");
  const qc = useQueryClient();

  const partnerId = contact.id;
  const partnerType = "staff";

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

  return (
    <div className="flex flex-col flex-1 overflow-hidden h-full">
      {/* Header */}
      <div className="flex items-center gap-3 px-4 py-3 border-b border-border shrink-0">
        <button onClick={onBack} className="text-primary text-sm font-medium">{t("common.back")}</button>
        <div className="flex-1 text-center min-w-0">
          <div className="font-semibold text-sm text-foreground truncate">{contact.displayName}</div>
          <div className="flex items-center justify-center gap-1.5 mt-0.5">
            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${contact.badgeColor}`}>
              {contact.badgeKey}
            </span>
            {contact.subtitle && (
              <span className="text-[11px] text-muted-foreground">{contact.subtitle}</span>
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
