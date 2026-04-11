import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { fmtTimestamp } from "@/lib/fmt";
import { Avatar } from "@/components/Avatar";
import { Send, PenSquare, Search } from "lucide-react";
import { EmptyState } from "@/components/EmptyState";
import { BottomSheet } from "@/components/BottomSheet";
import { toast } from "@/hooks/use-toast";
import { useI18n } from "@/lib/i18n";
import { useRole } from "@/lib/role";

const STAFF_IDS: Record<string, number> = { elevated_teacher: 3 };
const CLASSROOM_IDS: Record<string, number> = { elevated_teacher: 3 };
const STAFF_TYPE = "staff";

/* ── Main page ────────────────────────────────────────────────────── */

export default function TeacherMessages() {
  const { t } = useI18n();
  const { role } = useRole();
  const staffId = STAFF_IDS[role] ?? 3;
  const classroomId = CLASSROOM_IDS[role] ?? 3;
  const [activeThread, setActiveThread] = useState<any | null>(null);
  const [composing, setComposing] = useState(false);

  const { data: threads, isLoading } = useQuery({
    queryKey: ["/api/messages/threads", staffId, STAFF_TYPE],
    queryFn: async () => {
      const res = await fetch(`/api/messages/${staffId}?userType=${STAFF_TYPE}`);
      return res.json() as Promise<any[]>;
    },
    refetchInterval: 10000,
  });

  function openThread(recipientId: number, recipientType: string, recipientName: string, studentName?: string) {
    setComposing(false);
    setActiveThread({ recipientId, recipientType, recipientName, studentName });
  }

  if (activeThread) {
    return (
      <ThreadView
        thread={activeThread}
        senderId={staffId}
        senderType={STAFF_TYPE}
        onBack={() => setActiveThread(null)}
      />
    );
  }

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="px-4 md:px-6 py-4 md:py-6 max-w-4xl">

        {/* Header row */}
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-xs font-bold text-primary uppercase tracking-wider">
            {t("messages.title")}
          </h2>
          <button
            onClick={() => setComposing(true)}
            className="flex items-center gap-1.5 text-xs font-semibold text-primary bg-primary/10 px-3 py-1.5 rounded-full hover:bg-primary/20 transition-colors"
          >
            <PenSquare className="w-3.5 h-3.5" />
            {t("messages.compose_btn")}
          </button>
        </div>

        {/* Thread list */}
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
                onClick={() => openThread(thread.recipientId, thread.recipientType, thread.recipientName, thread.studentName)}
                className="w-full bg-card border border-card-border rounded-2xl p-4 shadow-xs text-left hover:bg-accent transition-colors"
              >
                <div className="flex items-center gap-3">
                  <Avatar
                    firstName={thread.recipientName?.split(" ")[0] ?? "?"}
                    lastName={thread.recipientName?.split(" ")[1] ?? "?"}
                    colorIndex={i}
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-sm text-foreground">{thread.recipientName}</span>
                      <span className="text-xs text-muted-foreground">{fmtTimestamp(thread.lastMessageAt)}</span>
                    </div>
                    {thread.studentName && (
                      <div className="text-[11px] text-secondary font-medium">{t("messages.parent_of", { name: thread.studentName })}</div>
                    )}
                    <p className="text-sm text-muted-foreground truncate mt-0.5">{thread.lastMessage}</p>
                  </div>
                  {thread.unreadCount > 0 && (
                    <span className="bg-primary text-primary-foreground text-xs w-5 h-5 rounded-full flex items-center justify-center font-semibold shrink-0">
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

      {/* Compose sheet */}
      <BottomSheet
        open={composing}
        onOpenChange={setComposing}
        title={t("messages.compose")}
      >
        <ComposeSheet
          classroomId={classroomId}
          existingThreads={threads ?? []}
          onSelect={(recipientId, recipientName, studentName) =>
            openThread(recipientId, "parent", recipientName, studentName)
          }
        />
      </BottomSheet>
    </div>
  );
}

/* ── Compose sheet ────────────────────────────────────────────────── */

function ComposeSheet({ classroomId, existingThreads, onSelect }: {
  classroomId: number;
  existingThreads: any[];
  onSelect: (recipientId: number, recipientName: string, studentName: string) => void;
}) {
  const { t } = useI18n();
  const [search, setSearch] = useState("");

  const { data: contacts, isLoading } = useQuery({
    queryKey: ["/api/classroom/contacts", classroomId],
    queryFn: async () => {
      const res = await fetch(`/api/classroom/${classroomId}/contacts`);
      return res.json() as Promise<{
        studentId: number;
        studentFirstName: string;
        studentLastName: string;
        parents: { id: number; firstName: string; lastName: string; relationship: string | null }[];
      }[]>;
    },
  });

  const filtered = useMemo(() => {
    if (!contacts) return [];
    const q = search.toLowerCase();
    return contacts
      .map((c) => ({
        ...c,
        parents: c.parents.filter(
          (p) =>
            !q ||
            `${p.firstName} ${p.lastName}`.toLowerCase().includes(q) ||
            `${c.studentFirstName} ${c.studentLastName}`.toLowerCase().includes(q)
        ),
      }))
      .filter((c) => c.parents.length > 0);
  }, [contacts, search]);

  const threadParentIds = new Set(
    existingThreads
      .filter((t) => t.recipientType === "parent")
      .map((t) => t.recipientId)
  );

  if (isLoading) {
    return (
      <div className="space-y-3 py-2">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="bg-muted rounded-2xl h-14 animate-pulse" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t("messages.contact_search")}
          className="w-full bg-muted border border-border rounded-xl pl-9 pr-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
          autoFocus
        />
      </div>

      {/* Grouped contacts */}
      {filtered.length === 0 ? (
        <p className="text-sm text-muted-foreground text-center py-4">{t("messages.no_contacts")}</p>
      ) : (
        <div className="space-y-4 max-h-72 overflow-y-auto">
          {filtered.map((student) => (
            <div key={student.studentId}>
              {/* Student label */}
              <div className="flex items-center gap-2 mb-1.5 px-1">
                <span className="text-[10px] font-bold text-primary uppercase tracking-wider">
                  {student.studentFirstName} {student.studentLastName}
                </span>
                <div className="flex-1 h-px bg-border" />
              </div>

              {/* Parent rows */}
              <div className="space-y-1">
                {student.parents.map((parent, pi) => {
                  const hasThread = threadParentIds.has(parent.id);
                  return (
                    <button
                      key={parent.id}
                      onClick={() =>
                        onSelect(
                          parent.id,
                          `${parent.firstName} ${parent.lastName}`,
                          `${student.studentFirstName} ${student.studentLastName}`
                        )
                      }
                      className="w-full flex items-center gap-3 bg-card border border-card-border rounded-xl px-3 py-2.5 hover:bg-accent transition-colors text-left"
                    >
                      <Avatar
                        firstName={parent.firstName}
                        lastName={parent.lastName}
                        size="sm"
                        colorIndex={parent.id}
                      />
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-semibold text-foreground">
                          {parent.firstName} {parent.lastName}
                        </div>
                        {parent.relationship && (
                          <div className="text-[11px] text-muted-foreground capitalize">{parent.relationship}</div>
                        )}
                      </div>
                      {hasThread && (
                        <span className="text-[10px] font-semibold text-secondary bg-secondary/15 px-2 py-0.5 rounded-full shrink-0">
                          {t("messages.existing")}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ── Thread view ──────────────────────────────────────────────────── */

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
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error ?? "Failed to send");
      }
    },
    onSuccess: () => {
      setText("");
      qc.invalidateQueries({ queryKey: ["/api/messages/thread", senderId, partnerId] });
      qc.invalidateQueries({ queryKey: ["/api/messages/threads", senderId, senderType] });
    },
    onError: (e: any) =>
      toast({ title: e?.message ?? t("messages.toast_failed"), variant: "destructive" }),
  });

  return (
    <div className="flex flex-col flex-1 overflow-hidden h-full">
      {/* Thread header */}
      <div className="flex items-center gap-3 px-4 py-3 border-b border-border shrink-0">
        <button onClick={onBack} className="text-primary text-sm font-medium">{t("common.back")}</button>
        <div className="flex-1 text-center min-w-0">
          <div className="font-semibold text-sm text-foreground truncate">{partnerName}</div>
          {thread.studentName && (
            <div className="text-[11px] text-secondary">{t("messages.parent_of", { name: thread.studentName })}</div>
          )}
        </div>
        <div className="w-10 shrink-0" />
      </div>

      {/* Message bubbles */}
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
