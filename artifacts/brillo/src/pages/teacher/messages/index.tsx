import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useI18n } from "@/lib/i18n";
import { useRole } from "@/lib/role";
import { toast } from "@/hooks/use-toast";
import type { Conversation } from "@workspace/api-client-react";
import { STAFF_IDS, LEAD_TEACHER_ID, LEAD_TEACHER_NAME } from "./constants";
import { ColleagueDirectCard } from "./components/ColleagueDirectCard";
import { ColleagueAdminCard } from "./components/ColleagueAdminCard";
import { InitiateColleagueCard } from "./components/InitiateColleagueCard";
import { ConversationView } from "./components/ConversationView";

export default function TeacherMessages() {
  const { t }    = useI18n();
  const { role } = useRole();
  const qc       = useQueryClient();
  const staffId          = STAFF_IDS[role] ?? 3;
  const isElevatedTeacher = role === "elevated_teacher";
  const [activeConv, setActiveConv] = useState<Conversation | null>(null);

  const { data: conversations = [], isLoading } = useQuery({
    queryKey: ["/api/conversations", staffId, "staff"],
    queryFn: async () => (await fetch(`/api/conversations?userId=${staffId}&userType=staff`)).json() as Promise<Conversation[]>,
    refetchInterval: 10000,
  });

  const { staffDirectConvs, staffAdminConv } = useMemo(() => ({
    staffDirectConvs: conversations.filter((c) => c.staffGroup === "staff_direct"),
    staffAdminConv:   conversations.find((c)  => c.staffGroup === "staff_admin") ?? null,
  }), [conversations]);

  const staffDirectConv = staffDirectConvs[0] ?? null;

  async function refreshAndOpen(id: number) {
    await qc.invalidateQueries({ queryKey: ["/api/conversations", staffId, "staff"] });
    const fresh = await fetch(`/api/conversations?userId=${staffId}&userType=staff`).then((r) => r.json()) as Conversation[];
    const conv  = fresh.find((c) => c.id === id);
    if (conv) setActiveConv(conv);
  }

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
    onSuccess: (data) => refreshAndOpen(data.id),
    onError:   () => toast({ title: t("messages.toast_failed"), variant: "destructive" }),
  });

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
    onSuccess: (data) => refreshAndOpen(data.id),
    onError:   () => toast({ title: t("messages.toast_failed"), variant: "destructive" }),
  });

  if (activeConv) {
    return (
      <ConversationView
        conversation={activeConv}
        senderId={staffId}
        senderType="staff"
        isElevatedTeacher={isElevatedTeacher}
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
        <h2 className="text-xs font-bold text-primary uppercase tracking-wider mb-3">{t("messages.title")}</h2>

        {isLoading ? (
          <div className="space-y-3">
            {[...Array(2)].map((_, i) => (
              <div key={i} className="bg-card border border-card-border rounded-2xl p-4 animate-pulse h-16" />
            ))}
          </div>
        ) : (
          <div className="space-y-4">
            {!isElevatedTeacher && (
              <div className="space-y-2">
                {staffDirectConv ? (
                  <ColleagueDirectCard
                    conv={staffDirectConv}
                    displayName={LEAD_TEACHER_NAME}
                    sublabel={t("messages.role_lead_teacher")}
                    onClick={() => setActiveConv(staffDirectConv)}
                  />
                ) : (
                  <InitiateColleagueCard
                    label={t("messages.lead_teacher_thread")}
                    sublabel={LEAD_TEACHER_NAME}
                    hint={t("messages.start_lead_teacher_thread")}
                    icon="teacher"
                    isPending={openLeadTeacherThread.isPending}
                    onClick={() => !anyPending && openLeadTeacherThread.mutate()}
                  />
                )}
              </div>
            )}

            {isElevatedTeacher && staffDirectConvs.length > 0 && (
              <section>
                <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 px-1">
                  {t("messages.section_direct")}
                </p>
                <div className="space-y-2">
                  {staffDirectConvs.map((conv) => {
                    const other = conv.participants.find((p) => p.type === "staff" && p.id !== staffId);
                    return (
                      <ColleagueDirectCard
                        key={conv.id}
                        conv={conv}
                        displayName={other?.name ?? t("messages.role_teacher")}
                        sublabel={t("messages.role_teacher")}
                        onClick={() => setActiveConv(conv)}
                      />
                    );
                  })}
                </div>
              </section>
            )}

            <div className="space-y-2">
              {staffAdminConv ? (
                <ColleagueAdminCard
                  conv={staffAdminConv}
                  onClick={() => setActiveConv(staffAdminConv)}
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
          </div>
        )}
      </div>
    </div>
  );
}
