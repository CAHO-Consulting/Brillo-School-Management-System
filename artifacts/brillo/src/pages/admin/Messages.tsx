import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { fmtTimestamp } from "@/lib/fmt";
import { Avatar } from "@/components/Avatar";
import { Send, PenSquare, Megaphone, Users, UserCog, ChevronRight } from "lucide-react";
import { EmptyState } from "@/components/EmptyState";
import { BottomSheet } from "@/components/BottomSheet";
import { FAB } from "@/components/FAB";
import { toast } from "@/hooks/use-toast";
import { useI18n } from "@/lib/i18n";
import { useRole } from "@/lib/role";

const ADMIN_IDS: Record<string, number> = { admin: 5, super_admin: 6 };
const ADMIN_TYPE = "staff";

/* ── Types ─────────────────────────────────────────────────────────── */

type StudentWithParents = {
  id: number;
  firstName: string;
  lastName: string;
  classroomName: string | null;
  parents: { id: number; firstName: string; lastName: string }[];
};

type Participant = { id: number; type: string; name: string };

type ConversationSummary = {
  id: number;
  studentId: number | null;
  studentName: string | null;
  staffGroup?: string;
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

type StaffMember = {
  id: number;
  firstName: string;
  lastName: string;
  role: string;
  classroomName: string | null;
};

type AdminThread = {
  recipientId: number;
  recipientType: string;
  recipientName: string;
  lastMessage: string;
  lastMessageAt: string;
  unreadCount: number;
};

type Announcement = {
  id: number;
  staffName: string;
  target: string;
  classroomId: number | null;
  content: string;
  sentAt: string;
};

type Classroom = { id: number; name: string };

type Tab = "families" | "staff" | "announcements";

/* ── Helpers ─────────────────────────────────────────────────────── */

function roleLabel(role: string, t: (k: string) => string): string {
  const map: Record<string, string> = {
    teacher: t("messages.role_teacher"),
    elevated_teacher: t("messages.role_lead_teacher"),
    administrator: t("messages.role_admin"),
    super_admin: t("role.super_admin"),
  };
  return map[role] ?? role;
}

function roleColor(role: string): string {
  if (role === "administrator" || role === "super_admin") return "bg-amber-100 text-amber-700";
  if (role === "elevated_teacher") return "bg-secondary/15 text-secondary";
  return "bg-muted text-muted-foreground";
}

function targetLabel(target: string, classroomId: number | null, classrooms: Classroom[], t: (k: string) => string): string {
  if (target === "all_families") return t("messages.announce_all_families");
  if (target === "all_staff") return t("messages.announce_all_staff");
  if (target === "classroom" && classroomId) {
    const room = classrooms.find((c) => c.id === classroomId);
    return room?.name ?? t("messages.announce_classroom");
  }
  return target;
}

function targetColor(target: string): string {
  if (target === "all_families") return "bg-primary/10 text-primary";
  if (target === "all_staff") return "bg-secondary/15 text-secondary";
  return "bg-amber-100 text-amber-700";
}

/* ── Main page ────────────────────────────────────────────────────── */

export default function AdminMessages() {
  const { t } = useI18n();
  const { role } = useRole();
  const adminId = ADMIN_IDS[role] ?? 5;
  const [tab, setTab] = useState<Tab>("families");
  const [composingAnnouncement, setComposingAnnouncement] = useState(false);

  // Group conversation (families tab)
  const [activeConv, setActiveConv] = useState<ConversationSummary | null>(null);

  // Direct DM (staff tab)
  const [activeThread, setActiveThread] = useState<{
    recipientId: number;
    recipientType: string;
    recipientName: string;
    recipientSubtitle?: string;
  } | null>(null);

  const qc = useQueryClient();

  const TABS: { key: Tab; labelKey: string; icon: React.ReactNode }[] = [
    { key: "families",      labelKey: "messages.tab_families",      icon: <Users className="w-4 h-4" /> },
    { key: "staff",         labelKey: "messages.tab_staff",         icon: <UserCog className="w-4 h-4" /> },
    { key: "announcements", labelKey: "messages.tab_announcements", icon: <Megaphone className="w-4 h-4" /> },
  ];

  const createConversation = useMutation({
    mutationFn: async ({ studentId }: { studentId: number }) => {
      const res = await fetch("/api/conversations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ staffId: adminId, studentId }),
      });
      if (!res.ok) throw new Error("Failed");
      return res.json() as Promise<{ id: number; existing: boolean }>;
    },
    onSuccess: async (data) => {
      await qc.invalidateQueries({ queryKey: ["/api/conversations", adminId, ADMIN_TYPE] });
      const fresh = await fetch(`/api/conversations?userId=${adminId}&userType=${ADMIN_TYPE}`).then((r) => r.json()) as ConversationSummary[];
      const conv = fresh.find((c) => c.id === data.id);
      if (conv) setActiveConv(conv);
    },
    onError: () => toast({ title: t("messages.toast_failed"), variant: "destructive" }),
  });

  // Group conversation view (families)
  if (activeConv) {
    return (
      <AdminConversationView
        conversation={activeConv}
        senderId={adminId}
        senderType={ADMIN_TYPE}
        onBack={() => {
          setActiveConv(null);
          qc.invalidateQueries({ queryKey: ["/api/conversations", adminId, ADMIN_TYPE] });
        }}
      />
    );
  }

  // Direct DM view (staff)
  if (activeThread) {
    return (
      <DirectThreadView
        senderId={adminId}
        senderType={ADMIN_TYPE}
        recipientId={activeThread.recipientId}
        recipientType={activeThread.recipientType}
        recipientName={activeThread.recipientName}
        recipientSubtitle={activeThread.recipientSubtitle}
        onBack={() => setActiveThread(null)}
      />
    );
  }

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="px-4 md:px-6 py-4 md:py-6 max-w-4xl">
        <h2 className="text-xs font-bold text-primary uppercase tracking-wider mb-4">
          {t("messages.title")}
        </h2>

        {/* Sub-tab switcher */}
        <div className="flex gap-1 bg-muted rounded-xl p-1 mb-5">
          {TABS.map(({ key, labelKey, icon }) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-xs font-semibold transition-colors ${
                tab === key
                  ? "bg-card text-primary shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {icon}
              {t(labelKey)}
            </button>
          ))}
        </div>

        {tab === "families" && (
          <FamiliesTab
            adminId={adminId}
            onOpenConversation={(conv) => setActiveConv(conv)}
            onCreateConversation={(studentId) => createConversation.mutate({ studentId })}
            isPending={createConversation.isPending}
          />
        )}
        {tab === "staff" && (
          <StaffTab
            adminId={adminId}
            selfId={adminId}
            onOpenThread={setActiveThread}
            onOpenConversation={(conv) => setActiveConv(conv)}
          />
        )}
        {tab === "announcements" && (
          <AnnouncementsTab />
        )}
      </div>

      {tab === "announcements" && (
        <>
          <BottomSheet
            open={composingAnnouncement}
            onOpenChange={setComposingAnnouncement}
            title={t("messages.announce_new")}
          >
            <ComposeAnnouncementSheet
              staffId={adminId}
              onDone={() => setComposingAnnouncement(false)}
            />
          </BottomSheet>
          <FAB
            onClick={() => setComposingAnnouncement(true)}
            icon={<PenSquare className="w-5 h-5" />}
            label={t("messages.compose_btn")}
          />
        </>
      )}
    </div>
  );
}

/* ── Families tab (student-centric with group conversations) ─────────── */

function FamiliesTab({ adminId, onOpenConversation, onCreateConversation, isPending }: {
  adminId: number;
  onOpenConversation: (conv: ConversationSummary) => void;
  onCreateConversation: (studentId: number) => void;
  isPending: boolean;
}) {
  const { t } = useI18n();

  const { data: students, isLoading: studentsLoading } = useQuery({
    queryKey: ["/api/admin/students"],
    queryFn: async () => {
      const res = await fetch("/api/admin/students");
      return res.json() as Promise<StudentWithParents[]>;
    },
  });

  const { data: conversations } = useQuery({
    queryKey: ["/api/conversations", adminId, ADMIN_TYPE],
    queryFn: async () => {
      const res = await fetch(`/api/conversations?userId=${adminId}&userType=${ADMIN_TYPE}`);
      return res.json() as Promise<ConversationSummary[]>;
    },
    refetchInterval: 15_000,
  });

  const convByStudent = useMemo(() => {
    const m = new Map<number, ConversationSummary>();
    conversations?.forEach((c) => { if (c.studentId != null) m.set(c.studentId, c); });
    return m;
  }, [conversations]);

  if (studentsLoading) {
    return (
      <div className="space-y-3">
        {[...Array(5)].map((_, i) => <div key={i} className="bg-card border border-card-border rounded-2xl p-4 animate-pulse h-18" />)}
      </div>
    );
  }

  if (!students || students.length === 0) {
    return <EmptyState type="messages" message={t("messages.no_contacts")} />;
  }

  return (
    <div className="space-y-2">
      {students.map((student, i) => {
        const conv = convByStudent.get(student.id);
        const parentNames = student.parents.map((p) => `${p.firstName} ${p.lastName}`).join(", ");

        return (
          <button
            key={student.id}
            disabled={isPending}
            onClick={() => {
              if (conv) {
                onOpenConversation(conv);
              } else {
                onCreateConversation(student.id);
              }
            }}
            className="w-full bg-card border border-card-border rounded-2xl p-4 shadow-xs text-left hover:bg-accent transition-colors disabled:opacity-60"
          >
            <div className="flex items-center gap-3">
              <Avatar
                firstName={student.firstName}
                lastName={student.lastName}
                colorIndex={i}
              />
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="font-semibold text-sm text-foreground">
                      {student.firstName} {student.lastName}
                    </span>
                    {student.classroomName && (
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full shrink-0 bg-muted text-muted-foreground">
                        {student.classroomName}
                      </span>
                    )}
                  </div>
                  {conv && (
                    <span className="text-xs text-muted-foreground shrink-0">{fmtTimestamp(conv.lastMessageAt)}</span>
                  )}
                </div>

                {/* Parent names */}
                {parentNames && (
                  <div className="flex items-center gap-1 mt-0.5">
                    <Users className="w-2.5 h-2.5 text-muted-foreground shrink-0" />
                    <span className="text-[11px] text-muted-foreground truncate">{parentNames}</span>
                  </div>
                )}

                <p className="text-sm text-muted-foreground truncate mt-1">
                  {conv?.lastMessage ?? t("messages.start_conversation")}
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {(conv?.unreadCount ?? 0) > 0 && (
                  <span className="bg-primary text-primary-foreground text-xs w-5 h-5 rounded-full flex items-center justify-center font-semibold">
                    {conv!.unreadCount > 9 ? "9+" : conv!.unreadCount}
                  </span>
                )}
                <ChevronRight className="w-4 h-4 text-muted-foreground" />
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
}

/* ── Staff tab ────────────────────────────────────────────────────── */

function StaffTab({ adminId, selfId, onOpenThread, onOpenConversation }: {
  adminId: number;
  selfId: number;
  onOpenThread: (t: { recipientId: number; recipientType: string; recipientName: string; recipientSubtitle?: string }) => void;
  onOpenConversation: (conv: ConversationSummary) => void;
}) {
  const { t } = useI18n();

  const { data: staffList, isLoading } = useQuery({
    queryKey: ["/api/staff"],
    queryFn: async () => {
      const res = await fetch("/api/staff");
      return res.json() as Promise<StaffMember[]>;
    },
  });

  const { data: threads } = useQuery({
    queryKey: ["/api/messages/threads/staff", adminId, ADMIN_TYPE],
    queryFn: async () => {
      const res = await fetch(`/api/messages/${adminId}?userType=${ADMIN_TYPE}`);
      return res.json() as Promise<AdminThread[]>;
    },
    refetchInterval: 15_000,
  });

  // Conversations from the conversations system (staff_admin threads from teachers)
  const { data: allConvs } = useQuery({
    queryKey: ["/api/conversations", adminId, ADMIN_TYPE],
    queryFn: async () => {
      const res = await fetch(`/api/conversations?userId=${adminId}&userType=${ADMIN_TYPE}`);
      return res.json() as Promise<ConversationSummary[]>;
    },
    refetchInterval: 15_000,
  });

  const staffAdminConvs = useMemo(
    () => (allConvs ?? []).filter((c) => c.staffGroup === "staff_admin"),
    [allConvs],
  );

  const threadMap = useMemo(() => {
    const m = new Map<number, AdminThread>();
    threads?.filter((th) => th.recipientType === "staff").forEach((th) => m.set(th.recipientId, th));
    return m;
  }, [threads]);

  const filteredStaff = useMemo(() => (staffList ?? []).filter((s) => s.id !== selfId), [staffList, selfId]);

  if (isLoading) {
    return (
      <div className="space-y-3">
        {[...Array(4)].map((_, i) => <div key={i} className="bg-card border border-card-border rounded-2xl p-4 animate-pulse h-16" />)}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Incoming staff messages (from conversations system) */}
      {staffAdminConvs.length > 0 && (
        <section>
          <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 px-1">
            {t("messages.section_incoming_staff")}
          </p>
          <div className="space-y-2">
            {staffAdminConvs.map((conv) => {
              const adminIdSet = new Set(Object.values(ADMIN_IDS));
              const initiator = conv.participants.find((p) => p.type === "staff" && !adminIdSet.has(p.id));
              const displayName = initiator?.name ?? t("messages.role_teacher");
              return (
                <button
                  key={conv.id}
                  onClick={() => onOpenConversation(conv)}
                  className="w-full bg-card border border-card-border rounded-2xl p-4 shadow-xs text-left hover:bg-accent transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-secondary/15 flex items-center justify-center shrink-0 text-sm font-bold text-secondary">
                      {displayName.charAt(0)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <span className="font-semibold text-sm text-foreground">{displayName}</span>
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-secondary/15 text-secondary shrink-0">
                            {t("messages.role_teacher")}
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
            })}
          </div>
        </section>
      )}

      {/* All staff — direct DM list */}
      {filteredStaff.length > 0 && (
        <section>
          {staffAdminConvs.length > 0 && (
            <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 px-1">
              {t("messages.section_direct")}
            </p>
          )}
          <div className="space-y-2">
            {filteredStaff.map((member, i) => {
              const thread = threadMap.get(member.id);
              return (
                <button
                  key={member.id}
                  onClick={() => onOpenThread({
                    recipientId: member.id,
                    recipientType: "staff",
                    recipientName: `${member.firstName} ${member.lastName}`,
                    recipientSubtitle: member.classroomName ?? undefined,
                  })}
                  className="w-full bg-card border border-card-border rounded-2xl p-4 shadow-xs text-left hover:bg-accent transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <Avatar firstName={member.firstName} lastName={member.lastName} colorIndex={i + 10} />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="font-semibold text-sm text-foreground truncate">
                            {member.firstName} {member.lastName}
                          </span>
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${roleColor(member.role)}`}>
                            {roleLabel(member.role, t)}
                          </span>
                        </div>
                        {thread && <span className="text-xs text-muted-foreground shrink-0">{fmtTimestamp(thread.lastMessageAt)}</span>}
                      </div>
                      {member.classroomName && (
                        <div className="text-[11px] text-muted-foreground">{member.classroomName}</div>
                      )}
                      <p className="text-sm text-muted-foreground truncate mt-0.5">
                        {thread ? thread.lastMessage : t("messages.start_conversation")}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {(thread?.unreadCount ?? 0) > 0 && (
                        <span className="bg-primary text-primary-foreground text-xs w-5 h-5 rounded-full flex items-center justify-center font-semibold">
                          {thread!.unreadCount > 9 ? "9+" : thread!.unreadCount}
                        </span>
                      )}
                      <ChevronRight className="w-4 h-4 text-muted-foreground" />
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {staffAdminConvs.length === 0 && filteredStaff.length === 0 && (
        <EmptyState type="messages" message={t("messages.no_contacts")} />
      )}
    </div>
  );
}

/* ── Announcements tab ────────────────────────────────────────────── */

function AnnouncementsTab() {
  const { t } = useI18n();

  const { data: classrooms } = useQuery({
    queryKey: ["/api/classrooms"],
    queryFn: async () => {
      const res = await fetch("/api/classrooms");
      return res.json() as Promise<Classroom[]>;
    },
  });

  const { data: announcements, isLoading } = useQuery({
    queryKey: ["/api/announcements"],
    queryFn: async () => {
      const res = await fetch("/api/announcements");
      return res.json() as Promise<Announcement[]>;
    },
    refetchInterval: 30_000,
  });

  if (isLoading) {
    return (
      <div className="space-y-3">
        {[...Array(3)].map((_, i) => <div key={i} className="bg-card border border-card-border rounded-2xl p-4 animate-pulse h-20" />)}
      </div>
    );
  }

  if (!announcements || announcements.length === 0) {
    return <EmptyState type="messages" message={t("messages.no_messages")} />;
  }

  return (
    <div className="space-y-3">
      {announcements.map((ann) => {
        const label = targetLabel(ann.target, ann.classroomId, classrooms ?? [], t);
        const color = targetColor(ann.target);
        return (
          <div key={ann.id} className="bg-card border border-card-border rounded-2xl p-4 shadow-xs">
            <div className="flex items-start justify-between gap-3 mb-2">
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${color}`}>{label}</span>
              <span className="text-xs text-muted-foreground shrink-0">{fmtTimestamp(ann.sentAt)}</span>
            </div>
            <p className="text-sm text-foreground leading-relaxed">{ann.content}</p>
            <div className="mt-2 text-[11px] text-muted-foreground">{ann.staffName}</div>
          </div>
        );
      })}
    </div>
  );
}

/* ── Compose announcement sheet ──────────────────────────────────── */

function ComposeAnnouncementSheet({ staffId, onDone }: { staffId: number; onDone: () => void }) {
  const { t } = useI18n();
  const qc = useQueryClient();
  const [target, setTarget] = useState<"all_families" | "all_staff" | "classroom">("all_families");
  const [classroomId, setClassroomId] = useState<number | null>(null);
  const [content, setContent] = useState("");

  const { data: classrooms } = useQuery({
    queryKey: ["/api/classrooms"],
    queryFn: async () => {
      const res = await fetch("/api/classrooms");
      return res.json() as Promise<Classroom[]>;
    },
  });

  const send = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/announcements", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ staffId, target, classroomId: target === "classroom" ? classroomId : null, content }),
      });
      if (!res.ok) throw new Error("Failed");
    },
    onSuccess: () => {
      toast({ title: t("messages.announce_sent") });
      qc.invalidateQueries({ queryKey: ["/api/announcements"] });
      onDone();
    },
    onError: () => toast({ title: t("messages.toast_failed"), variant: "destructive" }),
  });

  const canSend = content.trim().length > 0 && (target !== "classroom" || classroomId !== null);

  const TARGET_OPTIONS: { value: "all_families" | "all_staff" | "classroom"; labelKey: string }[] = [
    { value: "all_families", labelKey: "messages.announce_all_families" },
    { value: "all_staff",    labelKey: "messages.announce_all_staff" },
    { value: "classroom",    labelKey: "messages.announce_classroom" },
  ];

  return (
    <div className="space-y-4">
      <div>
        <div className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">
          {t("messages.announce_audience")}
        </div>
        <div className="flex gap-2 flex-wrap">
          {TARGET_OPTIONS.map(({ value, labelKey }) => (
            <button
              key={value}
              onClick={() => setTarget(value)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors border ${
                target === value
                  ? "bg-primary text-primary-foreground border-primary"
                  : "bg-card text-muted-foreground border-border hover:border-primary/50"
              }`}
            >
              {t(labelKey)}
            </button>
          ))}
        </div>
      </div>

      {target === "classroom" && (
        <div>
          <div className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">
            {t("messages.announce_classroom")}
          </div>
          <select
            value={classroomId ?? ""}
            onChange={(e) => setClassroomId(e.target.value ? parseInt(e.target.value, 10) : null)}
            className="w-full bg-muted border border-border rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
          >
            <option value="">— {t("messages.announce_select_classroom")} —</option>
            {classrooms?.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>
      )}

      <textarea
        value={content}
        onChange={(e) => setContent(e.target.value)}
        placeholder={t("messages.announce_content")}
        rows={4}
        className="w-full bg-muted border border-border rounded-2xl px-4 py-3 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-primary/30"
        autoFocus
      />

      <button
        onClick={() => canSend && send.mutate()}
        disabled={!canSend || send.isPending}
        className="w-full flex items-center justify-center gap-2 bg-primary text-primary-foreground rounded-2xl py-3 font-semibold text-sm disabled:opacity-40"
      >
        <Megaphone className="w-4 h-4" />
        {t("messages.announce_send")}
      </button>
    </div>
  );
}

/* ── Group conversation view (admin ↔ student's parents OR staff) ──────── */

function AdminConversationView({ conversation, senderId, senderType, onBack }: {
  conversation: ConversationSummary;
  senderId: number;
  senderType: string;
  onBack: () => void;
}) {
  const { t } = useI18n();
  const [text, setText] = useState("");
  const qc = useQueryClient();

  const isStaffAdminConv = conversation.staffGroup === "staff_admin";

  // For family convs: show student name + parents
  const parents = conversation.participants.filter((p) => p.type === "parent");
  const parentNames = parents.map((p) => p.name).join(", ");

  // For staff_admin convs: show the initiating teacher's name
  const initiator = isStaffAdminConv
    ? conversation.participants.find((p) => p.type === "staff" && p.id !== senderId)
    : null;
  const headerTitle = isStaffAdminConv
    ? (initiator?.name ?? t("messages.role_teacher"))
    : (conversation.studentName ?? "");
  const headerSub = isStaffAdminConv
    ? t("messages.role_teacher")
    : parentNames;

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
          <div className="font-semibold text-sm text-foreground truncate">
            {headerTitle}
          </div>
          {headerSub && (
            <div className="flex items-center justify-center gap-1 mt-0.5">
              {!isStaffAdminConv && <Users className="w-3 h-3 text-muted-foreground" />}
              <span className="text-[11px] text-muted-foreground truncate">{headerSub}</span>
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

/* ── Direct thread view (admin ↔ staff) ─────────────────────────────── */

function DirectThreadView({ senderId, senderType, recipientId, recipientType, recipientName, recipientSubtitle, onBack }: {
  senderId: number;
  senderType: string;
  recipientId: number;
  recipientType: string;
  recipientName: string;
  recipientSubtitle?: string;
  onBack: () => void;
}) {
  const { t } = useI18n();
  const [text, setText] = useState("");
  const qc = useQueryClient();

  const { data: messages } = useQuery({
    queryKey: ["/api/messages/thread", senderId, recipientId, recipientType],
    queryFn: async () => {
      const res = await fetch(
        `/api/messages/thread/${senderId}/${recipientId}?userType=${senderType}&recipientType=${recipientType}`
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
        body: JSON.stringify({ senderId, senderType, recipientId, recipientType, content }),
      });
      if (!res.ok) throw new Error("Failed to send");
    },
    onSuccess: () => {
      setText("");
      qc.invalidateQueries({ queryKey: ["/api/messages/thread", senderId, recipientId, recipientType] });
      qc.invalidateQueries({ queryKey: ["/api/messages/threads/staff", senderId, senderType] });
    },
    onError: () => toast({ title: t("messages.toast_failed"), variant: "destructive" }),
  });

  return (
    <div className="flex flex-col flex-1 overflow-hidden h-full">
      <div className="flex items-center gap-3 px-4 py-3 border-b border-border shrink-0">
        <button onClick={onBack} className="text-primary text-sm font-medium">{t("common.back")}</button>
        <div className="flex-1 text-center min-w-0">
          <div className="font-semibold text-sm text-foreground truncate">{recipientName}</div>
          {recipientSubtitle && (
            <div className="text-[11px] text-muted-foreground">{recipientSubtitle}</div>
          )}
        </div>
        <div className="w-10 shrink-0" />
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
        {messages && messages.length === 0 && (
          <p className="text-sm text-muted-foreground text-center py-8">{t("messages.start_thread")}</p>
        )}
        {messages?.map((msg: any) => {
          const isMe = msg.senderId === senderId && msg.senderType === senderType;
          return (
            <div key={msg.id} className={`flex ${isMe ? "justify-end" : "justify-start"}`}>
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
