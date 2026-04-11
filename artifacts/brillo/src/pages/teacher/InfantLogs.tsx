import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { fmtTimestampFull } from "@/lib/fmt";
import { Avatar } from "@/components/Avatar";
import { toast } from "@/hooks/use-toast";
import { FAB } from "@/components/FAB";
import { BottomSheet } from "@/components/BottomSheet";
import { FloatingInput, FloatingSelect } from "@/components/FloatingInput";
import { EmptyState } from "@/components/EmptyState";
import { useI18n } from "@/lib/i18n";

const CLASSROOM_ID = 1;
const STAFF_ID = 1;

const LOG_TYPES = ["feeding", "nap", "diaper", "mood", "milestone"] as const;
type LogType = typeof LOG_TYPES[number];

const LOG_ICONS: Record<LogType, string> = {
  feeding: "🍼", nap: "😴", diaper: "🧷", mood: "😊", milestone: "🌟"
};

export default function InfantLogs() {
  const { t } = useI18n();
  const [showForm, setShowForm] = useState(false);
  const [selectedStudentId, setSelectedStudentId] = useState<number | null>(null);
  const qc = useQueryClient();

  const { data: students } = useQuery({
    queryKey: ["/api/students", CLASSROOM_ID],
    queryFn: async () => {
      const res = await fetch(`/api/students?classroomId=${CLASSROOM_ID}`);
      return res.json() as Promise<any[]>;
    },
  });

  const { data: logs, isLoading } = useQuery({
    queryKey: ["/api/infant-logs/classroom", CLASSROOM_ID],
    queryFn: async () => {
      const res = await fetch(`/api/infant-logs/classroom/${CLASSROOM_ID}`);
      return res.json() as Promise<any[]>;
    },
    refetchInterval: 15000,
  });

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="px-4 md:px-6 py-4 md:py-6 max-w-5xl">
        <h2 className="text-xs font-bold text-primary uppercase tracking-wider mb-4">{t("logs.title")}</h2>

        {isLoading ? (
          <div className="space-y-3">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="bg-card border border-card-border rounded-2xl p-4 animate-pulse h-20" />
            ))}
          </div>
        ) : logs && logs.length > 0 ? (
          <div className="space-y-2">
            {logs.map((log: any, i: number) => (
              <LogCard key={log.id} log={log} colorIndex={i} />
            ))}
          </div>
        ) : (
          <EmptyState type="logs" message={t("logs.no_logs")} />
        )}
      </div>

      <FAB onClick={() => setShowForm(true)} label={t("logs.fab")} />

      <BottomSheet open={showForm} onOpenChange={setShowForm} title={t("logs.sheet_title")}>
        {students && (
          <LogForm
            students={students}
            staffId={STAFF_ID}
            selectedStudentId={selectedStudentId}
            onSelectStudent={setSelectedStudentId}
            onSuccess={() => {
              setShowForm(false);
              qc.invalidateQueries({ queryKey: ["/api/infant-logs/classroom", CLASSROOM_ID] });
              toast({ title: t("logs.toast_saved") });
            }}
          />
        )}
      </BottomSheet>
    </div>
  );
}

function LogForm({ students, staffId, selectedStudentId, onSelectStudent, onSuccess }: {
  students: any[]; staffId: number; selectedStudentId: number | null;
  onSelectStudent: (id: number) => void; onSuccess: () => void;
}) {
  const { t } = useI18n();
  const [logType, setLogType] = useState<LogType>("feeding");
  const [feedAmount, setFeedAmount] = useState("");
  const [feedType, setFeedType] = useState("bottle");
  const [mood, setMood] = useState("happy");
  const [notes, setNotes] = useState("");

  const create = useMutation({
    mutationFn: async () => {
      if (!selectedStudentId) throw new Error("Select a student");
      const body: any = { studentId: selectedStudentId, staffId, logType };
      if (logType === "feeding") { body.feedAmount = parseFloat(feedAmount) || null; body.feedType = feedType; }
      if (logType === "mood") { body.mood = mood; }
      if (notes) body.notes = notes;
      const res = await fetch("/api/infant-logs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error("Failed to save log");
    },
    onSuccess,
    onError: () => toast({ title: t("logs.toast_failed"), variant: "destructive" }),
  });

  return (
    <div className="space-y-4">
      <FloatingSelect
        label={t("logs.student")}
        value={selectedStudentId?.toString() ?? ""}
        onChange={(v) => onSelectStudent(Number(v))}
        options={students.map((s: any) => ({ value: s.id.toString(), label: `${s.firstName} ${s.lastName}` }))}
        required
      />

      <div>
        <label className="text-xs font-semibold text-muted-foreground mb-2 block">{t("logs.type")}</label>
        <div className="flex flex-wrap gap-2">
          {LOG_TYPES.map((lt) => (
            <button
              key={lt}
              onClick={() => setLogType(lt)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium border transition-colors ${
                logType === lt ? "bg-primary text-primary-foreground border-primary" : "bg-card border-border text-muted-foreground"
              }`}
            >
              <span>{LOG_ICONS[lt]}</span>
              <span>{t(`log.${lt}`)}</span>
            </button>
          ))}
        </div>
      </div>

      {logType === "feeding" && (
        <div className="grid grid-cols-2 gap-3">
          <FloatingInput
            label={t("logs.amount_oz")}
            type="number"
            value={feedAmount}
            onChange={setFeedAmount}
          />
          <FloatingSelect
            label={t("logs.feed_type")}
            value={feedType}
            onChange={setFeedType}
            options={[
              { value: "bottle", label: t("logs.bottle") },
              { value: "breast", label: t("logs.breast") },
              { value: "solids", label: t("logs.solids") },
            ]}
          />
        </div>
      )}

      {logType === "mood" && (
        <FloatingSelect
          label={t("logs.mood_label")}
          value={mood}
          onChange={setMood}
          options={[
            { value: "happy",    label: t("logs.happy") },
            { value: "content",  label: t("logs.content") },
            { value: "fussy",    label: t("logs.fussy") },
            { value: "crying",   label: t("logs.crying") },
            { value: "sleeping", label: t("logs.sleeping") },
          ]}
        />
      )}

      <FloatingInput label={t("logs.notes")} value={notes} onChange={setNotes} />

      <button
        onClick={() => create.mutate()}
        disabled={!selectedStudentId || create.isPending}
        className="w-full bg-primary text-primary-foreground rounded-xl py-3 text-sm font-semibold disabled:opacity-50"
      >
        {create.isPending ? t("logs.saving") : t("logs.save")}
      </button>
    </div>
  );
}

function LogCard({ log, colorIndex }: { log: any; colorIndex: number }) {
  const { t } = useI18n();
  const LOG_ICONS_TYPED = LOG_ICONS as Record<string, string>;
  const icon = LOG_ICONS_TYPED[log.logType] ?? "📋";
  const nameParts = (log.studentName as string)?.split(" ") ?? ["?", "?"];
  return (
    <div className="bg-card border border-card-border rounded-2xl p-4 shadow-sm">
      <div className="flex items-start gap-3">
        <Avatar firstName={nameParts[0]} lastName={nameParts[1] ?? "?"} size="sm" colorIndex={colorIndex} />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-sm font-bold text-foreground">{log.studentName}</span>
            <span className="text-base">{icon}</span>
            <span className="text-xs font-medium text-muted-foreground">{t(`log.${log.logType}`)}</span>
          </div>
          <div className="text-xs text-muted-foreground mt-1">
            {log.feedAmount && <span>{log.feedAmount}oz {log.feedType} · </span>}
            {log.mood && <span className="capitalize">{log.mood} · </span>}
            {log.napDuration && <span>{t("logs.nap_min", { min: log.napDuration })} · </span>}
            {fmtTimestampFull(log.loggedAt)}
          </div>
          {log.notes && <p className="text-xs text-foreground/70 mt-1 italic">{log.notes}</p>}
        </div>
      </div>
    </div>
  );
}
