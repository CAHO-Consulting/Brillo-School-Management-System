import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { EmptyState } from "@/components/EmptyState";
import { toast } from "@/hooks/use-toast";
import { useI18n } from "@/lib/i18n";
import type { Conversation } from "@workspace/api-client-react";
import { PARENT_ID, PARENT_TYPE, type StudentInfo } from "./constants";
import { buildConvMap } from "./helpers";
import { ConversationCard } from "./components/ConversationCard";
import { InitiateAdminCard } from "./components/InitiateAdminCard";
import { ConversationView } from "./components/ConversationView";

export default function ParentMessages() {
  const { t } = useI18n();
  const qc = useQueryClient();
  const [activeConv, setActiveConv] = useState<Conversation | null>(null);

  const conversationsKey = ["/api/conversations", PARENT_ID, PARENT_TYPE];

  const { data: conversations, isLoading } = useQuery({
    queryKey: conversationsKey,
    queryFn: async () => {
      const res = await fetch(`/api/conversations?userId=${PARENT_ID}&userType=${PARENT_TYPE}`);
      return res.json() as Promise<Conversation[]>;
    },
    refetchInterval: 10000,
  });

  const { data: myStudents } = useQuery({
    queryKey: ["/api/parents/students", PARENT_ID],
    queryFn: async () => {
      const res = await fetch(`/api/parents/${PARENT_ID}/students`);
      return res.json() as Promise<StudentInfo[]>;
    },
  });

  const convMap = useMemo(() => buildConvMap(conversations ?? []), [conversations]);

  const initAdminConv = useMutation({
    mutationFn: async (studentId: number) => {
      const res = await fetch("/api/conversations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ parentId: PARENT_ID, studentId }),
      });
      if (!res.ok) throw new Error("Failed");
      return res.json() as Promise<{ id: number; existing: boolean }>;
    },
    onSuccess: async (data) => {
      await qc.invalidateQueries({ queryKey: conversationsKey });
      const fresh = qc.getQueryData<Conversation[]>(conversationsKey) ?? [];
      const conv = fresh.find(c => c.id === data.id);
      if (conv) setActiveConv(conv);
    },
    onError: () => toast({ title: t("messages.toast_failed"), variant: "destructive" }),
  });

  if (activeConv) {
    return (
      <ConversationView
        conversation={activeConv}
        senderId={PARENT_ID}
        senderType={PARENT_TYPE}
        onBack={() => {
          setActiveConv(null);
          qc.invalidateQueries({ queryKey: conversationsKey });
        }}
      />
    );
  }

  const isEmpty = !isLoading && (!conversations || conversations.length === 0) && (!myStudents || myStudents.length === 0);

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="px-4 md:px-6 py-4 md:py-6 max-w-4xl">
        <h2 className="text-xs font-bold text-primary uppercase tracking-wider mb-3">
          {t("messages.title")}
        </h2>

        {isLoading ? (
          <div className="space-y-3">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="bg-card border border-card-border rounded-2xl p-4 animate-pulse h-20" />
            ))}
          </div>
        ) : isEmpty ? (
          <EmptyState type="messages" message={t("messages.no_messages")} />
        ) : (
          <div className="space-y-2">
            {(myStudents ?? []).map((student, si) => {
              const entry = convMap.get(student.id) ?? {};

              return (
                <div key={student.id}>
                  {/* Teacher thread */}
                  {entry.teacher && (
                    <ConversationCard
                      conv={entry.teacher}
                      colorIndex={si * 2}
                      onClick={() => setActiveConv(entry.teacher!)}
                    />
                  )}

                  {/* Admin thread — show existing or an initiate button */}
                  {entry.admin ? (
                    <ConversationCard
                      conv={entry.admin}
                      colorIndex={si * 2 + 1}
                      onClick={() => setActiveConv(entry.admin!)}
                    />
                  ) : (
                    <InitiateAdminCard
                      studentName={`${student.firstName} ${student.lastName}`}
                      isPending={initAdminConv.isPending}
                      onClick={() => initAdminConv.mutate(student.id)}
                    />
                  )}
                </div>
              );
            })}

            {/* Any conversations for students not in myStudents list (edge case) */}
            {(conversations ?? [])
              .filter(conv => !(myStudents ?? []).some(s => s.id === conv.studentId))
              .map((conv, i) => (
                <ConversationCard key={conv.id} conv={conv} colorIndex={i + 20} onClick={() => setActiveConv(conv)} />
              ))
            }
          </div>
        )}
      </div>
    </div>
  );
}
