import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { fmtTimestampFull } from "@/lib/fmt";
import { Avatar } from "@/components/Avatar";
import { toast } from "@/hooks/use-toast";
import { BottomSheet } from "@/components/BottomSheet";
import { FloatingInput, FloatingSelect, FloatingTextarea } from "@/components/FloatingInput";
import { EmptyState } from "@/components/EmptyState";
import { useI18n } from "@/lib/i18n";
import { Camera, BookOpen, Baby, Stethoscope, Moon, Droplets } from "lucide-react";
import type { Student, InfantLog } from "@workspace/api-client-react";

// Fields returned by API but not yet documented in the OpenAPI spec
type InfantLogView = InfantLog & {
  feedAmount?: number | null;
  feedType?: string | null;
  diaperType?: string | null;
  napDuration?: number | null;
  notes?: string | null;
  studentName?: string | null;
};

const CLASSROOM_ID = 1;
const STAFF_ID = 1;

type ActionKey = "photo" | "activity" | "feeding" | "diaper" | "nap" | "health";

const LOG_ICONS: Record<string, string> = {
  feeding: "🍼", nap: "😴", diaper: "🧷", mood: "😊",
  milestone: "🌟", health_check: "🩺",
};

interface QuickAction {
  key: ActionKey;
  icon: React.ReactNode;
  labelKey: string;
  color: string;
}

const QUICK_ACTIONS: QuickAction[] = [
  { key: "photo",    icon: <Camera className="w-6 h-6" />,      labelKey: "logs.post_photo",    color: "bg-primary/10 text-primary" },
  { key: "activity", icon: <BookOpen className="w-6 h-6" />,    labelKey: "logs.post_activity", color: "bg-secondary/15 text-secondary" },
  { key: "feeding",  icon: <span className="text-2xl">🍼</span>, labelKey: "logs.log_feeding",   color: "bg-amber-100 text-amber-700" },
  { key: "diaper",   icon: <Droplets className="w-6 h-6" />,    labelKey: "logs.log_diaper",    color: "bg-blue-100 text-blue-600" },
  { key: "nap",      icon: <Moon className="w-6 h-6" />,        labelKey: "logs.log_nap",       color: "bg-indigo-100 text-indigo-600" },
  { key: "health",   icon: <Stethoscope className="w-6 h-6" />, labelKey: "logs.health_check",  color: "bg-rose-100 text-rose-600" },
];

const SHEET_TITLES: Record<ActionKey, string> = {
  photo:    "logs.sheet_photo",
  activity: "logs.sheet_activity",
  feeding:  "logs.sheet_feeding",
  diaper:   "logs.sheet_diaper",
  nap:      "logs.sheet_nap",
  health:   "logs.sheet_health",
};

export default function InfantLogs() {
  const { t } = useI18n();
  const [activeAction, setActiveAction] = useState<ActionKey | null>(null);
  const qc = useQueryClient();

  const { data: students } = useQuery({
    queryKey: ["/api/students", CLASSROOM_ID],
    queryFn: async () => {
      const res = await fetch(`/api/students?classroomId=${CLASSROOM_ID}`);
      return res.json() as Promise<Student[]>;
    },
  });

  const { data: logs, isLoading } = useQuery({
    queryKey: ["/api/infant-logs/classroom", CLASSROOM_ID],
    queryFn: async () => {
      const res = await fetch(`/api/infant-logs/classroom/${CLASSROOM_ID}`);
      return res.json() as Promise<InfantLogView[]>;
    },
    refetchInterval: 15000,
  });

  function onSuccess(invalidateActivity = false) {
    setActiveAction(null);
    qc.invalidateQueries({ queryKey: ["/api/infant-logs/classroom", CLASSROOM_ID] });
    if (invalidateActivity) {
      qc.invalidateQueries({ queryKey: ["/api/activity/classroom", CLASSROOM_ID] });
    }
    toast({ title: t("logs.toast_saved") });
  }

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="px-4 md:px-6 py-4 md:py-6 max-w-5xl space-y-6">

        {/* ── Quick-action grid ────────────────────────────────────── */}
        <div>
          <h2 className="text-xs font-bold text-primary uppercase tracking-wider mb-3">
            {t("logs.quick_actions")}
          </h2>
          <div className="grid grid-cols-3 gap-3">
            {QUICK_ACTIONS.map((action) => (
              <button
                key={action.key}
                onClick={() => setActiveAction(action.key)}
                className={`flex flex-col items-center gap-2 rounded-2xl py-4 px-2 font-medium transition-all active:scale-95 ${action.color}`}
              >
                {action.icon}
                <span className="text-xs font-semibold text-center leading-tight">
                  {t(action.labelKey)}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* ── Today's logs feed ────────────────────────────────────── */}
        <div>
          <h2 className="text-xs font-bold text-primary uppercase tracking-wider mb-3">
            {t("logs.today_logs")}
          </h2>
          {isLoading ? (
            <div className="space-y-3">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="bg-card border border-card-border rounded-2xl p-4 animate-pulse h-20" />
              ))}
            </div>
          ) : logs && logs.length > 0 ? (
            <div className="space-y-2">
              {logs.map((log: InfantLogView, i: number) => (
                <LogCard key={log.id} log={log} colorIndex={i} />
              ))}
            </div>
          ) : (
            <EmptyState type="logs" message={t("logs.no_logs")} />
          )}
        </div>
      </div>

      {/* ── Bottom sheets ──────────────────────────────────────────── */}
      <BottomSheet
        open={activeAction !== null}
        onOpenChange={(o) => { if (!o) setActiveAction(null); }}
        title={activeAction ? t(SHEET_TITLES[activeAction]) : ""}
      >
        {students && activeAction === "photo" && (
          <PhotoForm students={students} staffId={STAFF_ID} onSuccess={() => onSuccess(true)} />
        )}
        {students && activeAction === "activity" && (
          <ActivityForm students={students} staffId={STAFF_ID} onSuccess={() => onSuccess(true)} />
        )}
        {students && activeAction === "feeding" && (
          <FeedingForm students={students} staffId={STAFF_ID} onSuccess={() => onSuccess()} />
        )}
        {students && activeAction === "diaper" && (
          <DiaperForm students={students} staffId={STAFF_ID} onSuccess={() => onSuccess()} />
        )}
        {students && activeAction === "nap" && (
          <NapForm students={students} staffId={STAFF_ID} onSuccess={() => onSuccess()} />
        )}
        {students && activeAction === "health" && (
          <HealthForm students={students} staffId={STAFF_ID} onSuccess={() => onSuccess()} />
        )}
      </BottomSheet>
    </div>
  );
}

/* ── Shared helpers ───────────────────────────────────────────────── */

function StudentChips({ students, selected, onToggle }: {
  students: Student[]; selected: number | null; onToggle: (id: number) => void;
}) {
  const { t } = useI18n();
  return (
    <div>
      <label className="text-xs font-semibold text-muted-foreground mb-2 block">{t("logs.student")}</label>
      <div className="flex flex-wrap gap-2">
        {students.map((s: Student) => (
          <button
            key={s.id}
            onClick={() => onToggle(s.id)}
            className={`px-3 py-1.5 rounded-full text-sm font-medium border transition-colors ${
              selected === s.id
                ? "bg-primary text-primary-foreground border-primary"
                : "bg-card border-border text-muted-foreground"
            }`}
          >
            {s.firstName}
          </button>
        ))}
      </div>
    </div>
  );
}

function SaveBtn({ disabled, pending, label }: { disabled: boolean; pending: boolean; label: string }) {
  const { t } = useI18n();
  return (
    <button
      type="button"
      disabled={disabled}
      className="w-full bg-primary text-primary-foreground rounded-xl py-3 text-sm font-semibold disabled:opacity-50"
    >
      {pending ? t("logs.saving") : label}
    </button>
  );
}

/* ── Individual forms ─────────────────────────────────────────────── */

function PhotoForm({ students, staffId, onSuccess }: { students: Student[]; staffId: number; onSuccess: () => void }) {
  const { t } = useI18n();
  const [studentId, setStudentId] = useState<number | null>(null);
  const [photoUrl, setPhotoUrl] = useState("");
  const [caption, setCaption] = useState("");
  const [photoError, setPhotoError] = useState(false);

  const create = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/activity", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          staffId,
          content: caption || t("logs.post_photo"),
          photoUrl: photoUrl.trim() || null,
          studentIds: studentId ? [studentId] : [],
        }),
      });
      if (!res.ok) throw new Error("Failed to post");
    },
    onSuccess,
    onError: () => toast({ title: t("logs.toast_failed"), variant: "destructive" }),
  });

  return (
    <div className="space-y-4">
      <StudentChips students={students} selected={studentId} onToggle={setStudentId} />
      <div>
        <label className="text-xs font-semibold text-muted-foreground mb-2 block">{t("logs.photo_url")}</label>
        <input
          type="url"
          value={photoUrl}
          onChange={(e) => { setPhotoUrl(e.target.value); setPhotoError(false); }}
          placeholder="https://..."
          className="w-full bg-muted border border-border rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
        />
        {photoUrl.trim() && !photoError && (
          <div className="mt-2 rounded-xl overflow-hidden border border-border bg-muted">
            <img src={photoUrl} alt="preview" className="w-full object-cover max-h-40" onError={() => setPhotoError(true)} />
          </div>
        )}
        {photoError && <p className="text-xs text-destructive mt-1">{t("activity.photo_url_invalid")}</p>}
      </div>
      <FloatingTextarea label={t("logs.caption")} value={caption} onChange={setCaption} rows={2} />
      <div onClick={() => create.mutate()}>
        <SaveBtn disabled={!photoUrl.trim() || create.isPending || photoError} pending={create.isPending} label={t("logs.post")} />
      </div>
    </div>
  );
}

function ActivityForm({ students, staffId, onSuccess }: { students: Student[]; staffId: number; onSuccess: () => void }) {
  const { t } = useI18n();
  const [studentId, setStudentId] = useState<number | null>(null);
  const [content, setContent] = useState("");

  const create = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/activity", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          staffId,
          content,
          photoUrl: null,
          studentIds: studentId ? [studentId] : [],
        }),
      });
      if (!res.ok) throw new Error("Failed to post");
    },
    onSuccess,
    onError: () => toast({ title: t("logs.toast_failed"), variant: "destructive" }),
  });

  return (
    <div className="space-y-4">
      <StudentChips students={students} selected={studentId} onToggle={setStudentId} />
      <FloatingTextarea label={t("activity.what_happened")} value={content} onChange={setContent} rows={3} />
      <div onClick={() => create.mutate()}>
        <SaveBtn disabled={!content.trim() || create.isPending} pending={create.isPending} label={t("logs.post")} />
      </div>
    </div>
  );
}

function FeedingForm({ students, staffId, onSuccess }: { students: Student[]; staffId: number; onSuccess: () => void }) {
  const { t } = useI18n();
  const [studentId, setStudentId] = useState<number | null>(null);
  const [amount, setAmount] = useState("");
  const [feedType, setFeedType] = useState("bottle");
  const [notes, setNotes] = useState("");

  const create = useMutation({
    mutationFn: async () => {
      if (!studentId) throw new Error("Select a student");
      const res = await fetch("/api/infant-logs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ studentId, staffId, logType: "feeding", feedAmount: amount, feedType, notes }),
      });
      if (!res.ok) throw new Error("Failed to save");
    },
    onSuccess,
    onError: () => toast({ title: t("logs.toast_failed"), variant: "destructive" }),
  });

  return (
    <div className="space-y-4">
      <StudentChips students={students} selected={studentId} onToggle={setStudentId} />
      <div className="grid grid-cols-2 gap-3">
        <FloatingInput label={t("logs.amount_oz")} type="number" value={amount} onChange={setAmount} />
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
      <FloatingInput label={t("logs.notes")} value={notes} onChange={setNotes} />
      <div onClick={() => create.mutate()}>
        <SaveBtn disabled={!studentId || create.isPending} pending={create.isPending} label={t("logs.save")} />
      </div>
    </div>
  );
}

function DiaperForm({ students, staffId, onSuccess }: { students: Student[]; staffId: number; onSuccess: () => void }) {
  const { t } = useI18n();
  const [studentId, setStudentId] = useState<number | null>(null);
  const [diaperType, setDiaperType] = useState("wet");
  const [notes, setNotes] = useState("");

  const create = useMutation({
    mutationFn: async () => {
      if (!studentId) throw new Error("Select a student");
      const res = await fetch("/api/infant-logs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ studentId, staffId, logType: "diaper", diaperType, notes }),
      });
      if (!res.ok) throw new Error("Failed to save");
    },
    onSuccess,
    onError: () => toast({ title: t("logs.toast_failed"), variant: "destructive" }),
  });

  return (
    <div className="space-y-4">
      <StudentChips students={students} selected={studentId} onToggle={setStudentId} />
      <FloatingSelect
        label={t("logs.diaper_type")}
        value={diaperType}
        onChange={setDiaperType}
        options={[
          { value: "wet",   label: t("logs.wet") },
          { value: "bm",    label: t("logs.messy") },
          { value: "both",  label: t("logs.both") },
          { value: "dry",   label: t("logs.dry") },
        ]}
      />
      <FloatingInput label={t("logs.notes")} value={notes} onChange={setNotes} />
      <div onClick={() => create.mutate()}>
        <SaveBtn disabled={!studentId || create.isPending} pending={create.isPending} label={t("logs.save")} />
      </div>
    </div>
  );
}

function NapForm({ students, staffId, onSuccess }: { students: Student[]; staffId: number; onSuccess: () => void }) {
  const { t } = useI18n();
  const [studentId, setStudentId] = useState<number | null>(null);
  const [duration, setDuration] = useState("");
  const [notes, setNotes] = useState("");

  const create = useMutation({
    mutationFn: async () => {
      if (!studentId) throw new Error("Select a student");
      const res = await fetch("/api/infant-logs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ studentId, staffId, logType: "nap", napDurationMinutes: duration, notes }),
      });
      if (!res.ok) throw new Error("Failed to save");
    },
    onSuccess,
    onError: () => toast({ title: t("logs.toast_failed"), variant: "destructive" }),
  });

  return (
    <div className="space-y-4">
      <StudentChips students={students} selected={studentId} onToggle={setStudentId} />
      <FloatingInput label={t("logs.duration_min")} type="number" value={duration} onChange={setDuration} />
      <FloatingInput label={t("logs.notes")} value={notes} onChange={setNotes} />
      <div onClick={() => create.mutate()}>
        <SaveBtn disabled={!studentId || !duration || create.isPending} pending={create.isPending} label={t("logs.save")} />
      </div>
    </div>
  );
}

function HealthForm({ students, staffId, onSuccess }: { students: Student[]; staffId: number; onSuccess: () => void }) {
  const { t } = useI18n();
  const [studentId, setStudentId] = useState<number | null>(null);
  const [temperature, setTemperature] = useState("");
  const [notes, setNotes] = useState("");

  const create = useMutation({
    mutationFn: async () => {
      if (!studentId) throw new Error("Select a student");
      const tempNote = temperature ? `Temp: ${temperature}°F. ${notes}` : notes;
      const res = await fetch("/api/infant-logs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ studentId, staffId, logType: "health_check", notes: tempNote }),
      });
      if (!res.ok) throw new Error("Failed to save");
    },
    onSuccess,
    onError: () => toast({ title: t("logs.toast_failed"), variant: "destructive" }),
  });

  return (
    <div className="space-y-4">
      <StudentChips students={students} selected={studentId} onToggle={setStudentId} />
      <FloatingInput label={t("logs.temperature")} type="number" value={temperature} onChange={setTemperature} />
      <FloatingTextarea label={t("logs.notes")} value={notes} onChange={setNotes} rows={3} />
      <div onClick={() => create.mutate()}>
        <SaveBtn disabled={!studentId || (!temperature && !notes) || create.isPending} pending={create.isPending} label={t("logs.save")} />
      </div>
    </div>
  );
}

/* ── Log card ─────────────────────────────────────────────────────── */

function LogCard({ log, colorIndex }: { log: InfantLogView; colorIndex: number }) {
  const { t } = useI18n();
  const icon = LOG_ICONS[log.logType] ?? "📋";
  const nameParts = (log.studentName as string)?.split(" ") ?? ["?", "?"];
  return (
    <div className="bg-card border border-card-border rounded-2xl p-4 shadow-xs">
      <div className="flex items-start gap-3">
        <Avatar firstName={nameParts[0]} lastName={nameParts[1] ?? "?"} size="sm" colorIndex={colorIndex} />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-sm font-bold text-foreground">{log.studentName}</span>
            <span className="text-base">{icon}</span>
            <span className="text-xs font-medium text-muted-foreground">{t(`log.${log.logType}`) || log.logType}</span>
          </div>
          <div className="text-xs text-muted-foreground mt-1">
            {log.feedAmount && <span>{log.feedAmount}oz {log.feedType} · </span>}
            {log.diaperType && <span className="capitalize">{log.diaperType} · </span>}
            {log.napDuration && <span>{t("logs.nap_min", { min: log.napDuration })} · </span>}
            {fmtTimestampFull(log.loggedAt)}
          </div>
          {log.notes && <p className="text-xs text-foreground/70 mt-1 italic">{log.notes}</p>}
        </div>
      </div>
    </div>
  );
}
