import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useI18n } from "@/lib/i18n";
import { toast } from "@/hooks/use-toast";
import { BottomSheet } from "@/components/BottomSheet";
import { EmptyState } from "@/components/EmptyState";
import type { Student, InfantLog } from "@workspace/api-client-react";
import { CLASSROOM_ID, STAFF_ID, QUICK_ACTIONS, SHEET_TITLES, type ActionKey } from "./constants";
import { LogCard } from "./components/LogCard";
import { PhotoForm } from "./components/PhotoForm";
import { ActivityForm } from "./components/ActivityForm";
import { FeedingForm } from "./components/FeedingForm";
import { DiaperForm } from "./components/DiaperForm";
import { NapForm } from "./components/NapForm";
import { HealthForm } from "./components/HealthForm";

export default function InfantLogs() {
  const { t }  = useI18n();
  const qc     = useQueryClient();
  const [activeAction, setActiveAction] = useState<ActionKey | null>(null);

  const { data: students } = useQuery({
    queryKey: ["/api/students", CLASSROOM_ID],
    queryFn: async () => (await fetch(`/api/students?classroomId=${CLASSROOM_ID}`)).json() as Promise<Student[]>,
  });

  const { data: logs, isLoading } = useQuery({
    queryKey: ["/api/infant-logs/classroom", CLASSROOM_ID],
    queryFn: async () => (await fetch(`/api/infant-logs/classroom/${CLASSROOM_ID}`)).json() as Promise<InfantLog[]>,
    refetchInterval: 15000,
  });

  function onSuccess(invalidateActivity = false) {
    setActiveAction(null);
    qc.invalidateQueries({ queryKey: ["/api/infant-logs/classroom", CLASSROOM_ID] });
    if (invalidateActivity) qc.invalidateQueries({ queryKey: ["/api/activity/classroom", CLASSROOM_ID] });
    toast({ title: t("logs.toast_saved") });
  }

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="px-4 md:px-6 py-4 md:py-6 max-w-5xl space-y-6">
        <div>
          <h2 className="text-xs font-bold text-primary uppercase tracking-wider mb-3">{t("logs.quick_actions")}</h2>
          <div className="grid grid-cols-3 gap-3">
            {QUICK_ACTIONS.map((action) => (
              <button
                key={action.key}
                onClick={() => setActiveAction(action.key)}
                className={`flex flex-col items-center gap-2 rounded-2xl py-4 px-2 font-medium transition-all active:scale-95 ${action.color}`}
              >
                {typeof action.icon === "string"
                  ? <span className="text-2xl">{action.icon}</span>
                  : action.icon}
                <span className="text-xs font-semibold text-center leading-tight">{t(action.labelKey)}</span>
              </button>
            ))}
          </div>
        </div>

        <div>
          <h2 className="text-xs font-bold text-primary uppercase tracking-wider mb-3">{t("logs.today_logs")}</h2>
          {isLoading ? (
            <div className="space-y-3">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="bg-card border border-card-border rounded-2xl p-4 animate-pulse h-20" />
              ))}
            </div>
          ) : logs && logs.length > 0 ? (
            <div className="space-y-2">
              {logs.map((log: InfantLog, i: number) => (
                <LogCard key={log.id} log={log} colorIndex={i} />
              ))}
            </div>
          ) : (
            <EmptyState type="logs" message={t("logs.no_logs")} />
          )}
        </div>
      </div>

      <BottomSheet
        open={activeAction !== null}
        onOpenChange={(o) => { if (!o) setActiveAction(null); }}
        title={activeAction ? t(SHEET_TITLES[activeAction]) : ""}
      >
        {students && activeAction === "photo"    && <PhotoForm    students={students} staffId={STAFF_ID} onSuccess={() => onSuccess(true)} />}
        {students && activeAction === "activity" && <ActivityForm students={students} staffId={STAFF_ID} onSuccess={() => onSuccess(true)} />}
        {students && activeAction === "feeding"  && <FeedingForm  students={students} staffId={STAFF_ID} onSuccess={() => onSuccess()} />}
        {students && activeAction === "diaper"   && <DiaperForm   students={students} staffId={STAFF_ID} onSuccess={() => onSuccess()} />}
        {students && activeAction === "nap"      && <NapForm      students={students} staffId={STAFF_ID} onSuccess={() => onSuccess()} />}
        {students && activeAction === "health"   && <HealthForm   students={students} staffId={STAFF_ID} onSuccess={() => onSuccess()} />}
      </BottomSheet>
    </div>
  );
}
