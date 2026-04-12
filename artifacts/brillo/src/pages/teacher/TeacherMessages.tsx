import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { fmtTimestamp } from "@/lib/fmt";
import { Avatar } from "@/components/Avatar";
import { Send, PenSquare, Users, ShieldCheck, GraduationCap } from "lucide-react";
import { EmptyState } from "@/components/EmptyState";
import { BottomSheet } from "@/components/BottomSheet";
import { FAB } from "@/components/FAB";
import { toast } from "@/hooks/use-toast";
import { useI18n } from "@/lib/i18n";
import { useRole } from "@/lib/role";

/* ── Staff config ─────────────────────────────────────────────────── */
const STAFF_IDS: Record<string, number> = { teacher: 1, elevated_teacher: 3 };
const CLASSROOM_IDS: Record<string, number> = { teacher: 1, elevated_teacher: 3 };

// The one lead teacher in the demo school (Priya Sharma)
const LEAD_TEACHER_ID = 3;
const LEAD_TEACHER_NAME = "Priya Sharma";

/* ── Types ─────────────────────────────────────────────────────────── */

type Participant = { id: number; type: string; name: string };

type ConversationSummary = {
  id: number;
  studentId: number | null;
  studentName: string | null;
  staffGroup: string;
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
  const isElevatedTeacher = role === "elevated_teacher";

  const [activeConv, setActiveConv] = useState<ConversationSummary | null>(null);
  const [composing, setComposing] = useState(false);
  const qc = useQueryClient();

  const { data: conversations = [], isLoading } = useQuery({
    queryKey: ["/api/conversations", staffId, "staff"],
    queryFn: async () => {
      const res = await fetch(`/api/conversations?userId=${staffId}&userType=staff`);
      return res.json() as Promise<ConversationSummary[]>;
    },
    refetchInterval: 10000,
  });

  // Split into colleague threads vs family threads
  const { staffDirectConv, staffAdminConv, familyConvs } = useMemo(() => {
    const staffDirectConv = conversations.find((c) => c.staffGroup === "staff_direct") ?? null;
    const staffAdminConv = conversations.find((c) => c.staffGroup === "staff_admin") ?? null;
    const familyConvs = conversations.filter((c) => c.staffGroup === "teacher" || c.staffGroup === "admin");
    return { staffDirectConv, staffAdminConv, familyConvs };
  }, [conversations]);

  function openConversation(conv: ConversationSummary) {
    setComposing(false);
    setActiveConv(conv);
  }

  // Start or open the 1-to-1 lead teacher thread
  const openLeadTeacherThread = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/conversations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ staffId, targetStaffId: LEAD_TEACHER_ID }),
      });
      if (!res.ok) throw new Error("Failed");
      return res.json() as Promise<{ id: number; existing: boolean }>;
    },
    onSuccess: async (data) => {
      await qc.invalidateQueries({ queryKey: ["/api/conversations", staffId, "staff"] });
      const fresh = await fetch(`/api/conversations?userId=${staffId}&userType=staff`).then((r) => r.json()) as ConversationSummary[];
      const conv = fresh.find((c) => c.id === data.id);
      if (conv) setActiveConv(conv);
    },
    onError: () => toast({ title: t("messages.toast_failed"), variant: "destructive" }),
  });

  // Start or open the staff → admin group thread
  const openAdminThread = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/conversations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ staffId, adminGroup: true }),
      });
      if (!res.ok) throw new Error("Failed");
      return res.json() as Promise<{ id: number; existing: boolean }>;
    },
    onSuccess: async (data) => {
      await qc.invalidateQueries({ queryKey: ["/api/conversations", staffId, "staff"] });
      const fresh = await fetch(`/api/conversations?userId=${staffId}&userType=staff`).then((r) => r.json()) as ConversationSummary[];
      const conv = fresh.find((c) => c.id === data.id);
      if (conv) setActiveConv(conv);
    },
    onError: () => toast({ title: t("messages.toast_failed"), variant: "destructive" }),
  });

  // Create student thread (existing FAB behaviour)
  const createStudentConv = useMutation({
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
        onBack={() => {
          setActiveConv(null);
          qc.invalidateQueries({ queryKey: ["/api/conversations", staffId, "staff"] });
        }}
      />
    );
  }

  const anyPending = openLeadTeacherThread.isPending || openAdminThread.isPending;

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="px-4 md:px-6 py-4 md:py-6 max-w-4xl">
        <h2 className="text-xs font-bold text-primary uppercase tracking-wider mb-3">
          {t("messages.title")}
        </h2>

        {isLoading ? (
          <div className="space-y-3">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="bg-card border border-card-border rounded-2xl p-4 animate-pulse h-16" />
            ))}
          </div>
        ) : (
          <div className="space-y-4">
            {/* ── Colleagues section ─────────────────────────────────── */}
            <section>
              <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 px-1">
                {t("messages.section_colleagues")}
              </p>
              <div className="space-y-2">
                {/* Lead Teacher thread — only shown for regular teachers */}
                {!isElevatedTeacher && (
                  staffDirectConv ? (
                    <ColleagueDirectCard
                      conv={staffDirectConv}
                      myId={staffId}
                      leadTeacherName={LEAD_TEACHER_NAME}
                      onClick={() => openConversation(staffDirectConv)}
                    />
                  ) : (
                    <InitiateColleagueCard
                      label={t("messages.lead_teacher_thread")}
                      sublabel={LEAD_TEACHER_NAME}
                      hint={t("messages.start_lead_teacher_thread")}
                      icon="teacher"
                      isPending={openLeadTeacherThread.isPending}
                      onClick={() => openLeadTeacherThread.mutate()}
                    />
                  )
                )}

                {/* Admin group thread */}
                {staffAdminConv ? (
                  <ColleagueAdminCard
                    conv={staffAdminConv}
                    onClick={() => openConversation(staffAdminConv)}
                  />
                ) : (
                  <InitiateColleagueCard
                    label={t("messages.administration")}
                    sublabel={t("messages.role_admin")}
                    hint={t("messages.start_staff_admin_thread")}
                    icon="admin"
                    isPending={openAdminThread.isPending}
                    onClick={() => !anyPending && openAdminThread.mutate()}
                  />
                )}
              </div>
            </section>

            {/* ── Family threads section ─────────────────────────────── */}
            <section>
              <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 px-1">
                {t("messages.section_families")}
              </p>
              {familyConvs.length > 0 ? (
                <div className="space-y-2">
                  {familyConvs.map((conv, i) => {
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
                            firstName={(conv.studentName ?? "?").split(" ")[0]}
                            lastName={(conv.studentName ?? "?").split(" ")[1] ?? "?"}
                            colorIndex={i + 10}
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
                <p className="text-sm text-muted-foreground px-1">{t("messages.no_family_threads")}</p>
              )}
            </section>
          </div>
        )}
      </div>

      {/* Compose sheet — student picker */}
      <BottomSheet open={composing} onOpenChange={setComposing} title={t("messages.select_student")}>
        <StudentPickerSheet
          classroomId={classroomId}
          existingStudentIds={new Set(familyConvs.map((c) => c.studentId).filter(Boolean) as number[])}
          onSelect={(studentId) => createStudentConv.mutate({ studentId })}
          isPending={createStudentConv.isPending}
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

/* ── Colleague: existing direct (1-to-1) card ──────────────────────── */

function ColleagueDirectCard({ conv, myId, leadTeacherName, onClick }: {
  conv: ConversationSummary;
  myId: number;
  leadTeacherName: string;
  onClick: () => void;
}) {
  const { t } = useI18n();
  return (
    <button
      onClick={onClick}
      className="w-full bg-card border border-card-border rounded-2xl p-4 shadow-xs text-left hover:bg-accent transition-colors"
    >
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-full bg-secondary/15 flex items-center justify-center shrink-0">
          <GraduationCap className="w-5 h-5 text-secondary" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <span className="font-semibold text-sm text-foreground">{leadTeacherName}</span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-secondary/15 text-secondary shrink-0">
                {t("messages.role_lead_teacher")}
              </span>
            </div>
            <span className="text-xs text-muted-foreground shrink-0">{fmtTimestamp(conv.lastMessageAt)}</span>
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

/* ── Colleague: existing admin group card ──────────────────────────── */

function ColleagueAdminCard({ conv, onClick }: {
  conv: ConversationSummary;
  onClick: () => void;
}) {
  const { t } = useI18n();
  const adminMembers = conv.participants.filter((p) => p.type === "staff" && p.id !== conv.participants.find(() => true)?.id);
  return (
    <button
      onClick={onClick}
      className="w-full bg-card border border-card-border rounded-2xl p-4 shadow-xs text-left hover:bg-accent transition-colors"
    >
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-full bg-amber-100 flex items-center justify-center shrink-0">
          <ShieldCheck className="w-5 h-5 text-amber-700" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <span className="font-semibold text-sm text-foreground">{t("messages.administration")}</span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 shrink-0">
                {t("messages.role_admin")}
              </span>
            </div>
            <span className="text-xs text-muted-foreground shrink-0">{fmtTimestamp(conv.lastMessageAt)}</span>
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

/* ── Initiate colleague thread button ──────────────────────────────── */

function InitiateColleagueCard({ label, sublabel, hint, icon, isPending, onClick }: {
  label: string;
  sublabel: string;
  hint: string;
  icon: "teacher" | "admin";
  isPending: boolean;
  onClick: () => void;
}) {
  const isAdmin = icon === "admin";
  return (
    <button
      onClick={onClick}
      disabled={isPending}
      className={`w-full bg-card border border-dashed rounded-2xl p-4 shadow-xs text-left transition-colors disabled:opacity-60 ${
        isAdmin
          ? "border-amber-300 hover:bg-amber-50/50"
          : "border-secondary/40 hover:bg-secondary/5"
      }`}
    >
      <div className="flex items-center gap-3">
        <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
          isAdmin ? "bg-amber-50 border border-amber-200" : "bg-secondary/10 border border-secondary/20"
        }`}>
          {isAdmin
            ? <ShieldCheck className="w-5 h-5 text-amber-400" />
            : <GraduationCap className="w-5 h-5 text-secondary/60" />
          }
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="font-semibold text-sm text-foreground">{label}</span>
            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
              isAdmin ? "bg-amber-100 text-amber-700" : "bg-secondary/15 text-secondary"
            }`}>
              {sublabel}
            </span>
          </div>
          <p className={`text-xs font-medium mt-0.5 ${isAdmin ? "text-amber-600" : "text-secondary"}`}>{hint}</p>
        </div>
      </div>
    </button>
  );
}

/* ── Student picker for compose FAB ────────────────────────────────── */

function StudentPickerSheet({ classroomId, existingStudentIds, onSelect, isPending }: {
  classroomId: number;
  existingStudentIds: Set<number>;
  onSelect: (studentId: number) => void;
  isPending: boolean;
}) {
  const { t } = useI18n();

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

/* ── Shared conversation view ──────────────────────────────────────── */

function ConversationView({ conversation, senderId, senderType, onBack }: {
  conversation: ConversationSummary;
  senderId: number;
  senderType: string;
  onBack: () => void;
}) {
  const { t } = useI18n();
  const [text, setText] = useState("");
  const qc = useQueryClient();

  const isStaffDirect = conversation.staffGroup === "staff_direct";
  const isStaffAdmin = conversation.staffGroup === "staff_admin";
  const isStudentThread = !isStaffDirect && !isStaffAdmin;

  const otherStaff = conversation.participants.filter((p) => p.type === "staff" && p.id !== senderId);
  const parents = conversation.participants.filter((p) => p.type === "parent");

  let headerTitle = "";
  let headerSub = "";
  if (isStaffDirect) {
    headerTitle = otherStaff[0]?.name ?? LEAD_TEACHER_NAME;
    headerSub = t("messages.role_lead_teacher");
  } else if (isStaffAdmin) {
    headerTitle = t("messages.administration");
    headerSub = otherStaff.map((s) => s.name.split(" ")[0]).join(", ");
  } else {
    headerTitle = `${t("messages.about")} ${conversation.studentName}`;
    headerSub = parents.map((p) => p.name).join(", ");
  }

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
      qc.invalidateQueries({ queryKey: ["/api/conversations", senderId, senderType] });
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
          <div className="flex items-center justify-center gap-1.5">
            {isStaffAdmin && <ShieldCheck className="w-3.5 h-3.5 text-amber-600 shrink-0" />}
            {isStaffDirect && <GraduationCap className="w-3.5 h-3.5 text-secondary shrink-0" />}
            <span className="font-semibold text-sm text-foreground truncate">{headerTitle}</span>
          </div>
          {headerSub && (
            <div className="text-[11px] text-muted-foreground mt-0.5 truncate">{headerSub}</div>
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

      {/* Input */}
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
