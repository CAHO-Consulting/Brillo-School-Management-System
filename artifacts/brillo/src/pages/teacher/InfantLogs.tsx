import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { fmtTimestampFull } from "@/lib/fmt";
import { Avatar } from "@/components/Avatar";
import { toast } from "@/hooks/use-toast";
import { Plus, Baby, ChevronDown, ChevronUp } from "lucide-react";

const CLASSROOM_ID = 1; // Infant I
const STAFF_ID = 1;    // Elena Voss

const LOG_TYPES = ["feeding", "nap", "diaper", "mood", "milestone"] as const;
type LogType = typeof LOG_TYPES[number];

const LOG_ICONS: Record<LogType, string> = {
  feeding: "🍼", nap: "😴", diaper: "🧷", mood: "😊", milestone: "🌟"
};

export default function InfantLogs() {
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
      <div className="px-4 py-4">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Today's Infant Logs</h2>
          <button
            onClick={() => setShowForm((v) => !v)}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-primary text-primary-foreground rounded-full text-sm font-medium"
          >
            <Plus className="w-4 h-4" />
            Add Log
          </button>
        </div>

        {showForm && students && (
          <LogForm
            students={students}
            staffId={STAFF_ID}
            selectedStudentId={selectedStudentId}
            onSelectStudent={setSelectedStudentId}
            onSuccess={() => {
              setShowForm(false);
              qc.invalidateQueries({ queryKey: ["/api/infant-logs/classroom", CLASSROOM_ID] });
              toast({ title: "Log saved" });
            }}
          />
        )}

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
          <div className="text-center py-12 text-muted-foreground text-sm">
            <Baby className="w-8 h-8 mx-auto mb-2 opacity-30" />
            No logs recorded yet today
          </div>
        )}
      </div>
    </div>
  );
}

function LogForm({ students, staffId, selectedStudentId, onSelectStudent, onSuccess }: {
  students: any[]; staffId: number; selectedStudentId: number | null;
  onSelectStudent: (id: number) => void; onSuccess: () => void;
}) {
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
    onError: () => toast({ title: "Failed to save log", variant: "destructive" }),
  });

  return (
    <div className="bg-card border border-card-border rounded-2xl p-4 mb-4 space-y-3">
      <h3 className="text-sm font-semibold text-foreground">New Infant Log</h3>

      <div>
        <label className="text-xs text-muted-foreground mb-1 block">Student</label>
        <select
          value={selectedStudentId ?? ""}
          onChange={(e) => onSelectStudent(Number(e.target.value))}
          className="w-full bg-muted border border-border rounded-xl px-3 py-2 text-sm"
        >
          <option value="">Select student...</option>
          {students.map((s: any) => (
            <option key={s.id} value={s.id}>{s.firstName} {s.lastName}</option>
          ))}
        </select>
      </div>

      <div>
        <label className="text-xs text-muted-foreground mb-1 block">Type</label>
        <div className="flex flex-wrap gap-2">
          {LOG_TYPES.map((t) => (
            <button
              key={t}
              onClick={() => setLogType(t)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium border transition-colors ${
                logType === t ? "bg-primary text-primary-foreground border-primary" : "bg-muted border-border text-muted-foreground"
              }`}
            >
              <span>{LOG_ICONS[t]}</span>
              <span className="capitalize">{t}</span>
            </button>
          ))}
        </div>
      </div>

      {logType === "feeding" && (
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="text-xs text-muted-foreground mb-1 block">Amount (oz)</label>
            <input
              type="number"
              value={feedAmount}
              onChange={(e) => setFeedAmount(e.target.value)}
              className="w-full bg-muted border border-border rounded-xl px-3 py-2 text-sm"
              placeholder="e.g. 4"
            />
          </div>
          <div>
            <label className="text-xs text-muted-foreground mb-1 block">Type</label>
            <select
              value={feedType}
              onChange={(e) => setFeedType(e.target.value)}
              className="w-full bg-muted border border-border rounded-xl px-3 py-2 text-sm"
            >
              <option value="bottle">Bottle</option>
              <option value="breast">Breast</option>
              <option value="solids">Solids</option>
            </select>
          </div>
        </div>
      )}

      {logType === "mood" && (
        <div>
          <label className="text-xs text-muted-foreground mb-1 block">Mood</label>
          <select
            value={mood}
            onChange={(e) => setMood(e.target.value)}
            className="w-full bg-muted border border-border rounded-xl px-3 py-2 text-sm"
          >
            {["happy", "content", "fussy", "crying", "sleeping"].map((m) => (
              <option key={m} value={m} className="capitalize">{m}</option>
            ))}
          </select>
        </div>
      )}

      <div>
        <label className="text-xs text-muted-foreground mb-1 block">Notes (optional)</label>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={2}
          className="w-full bg-muted border border-border rounded-xl px-3 py-2 text-sm resize-none"
          placeholder="Add a note..."
        />
      </div>

      <div className="flex gap-2 pt-1">
        <button
          onClick={() => create.mutate()}
          disabled={!selectedStudentId || create.isPending}
          className="flex-1 bg-primary text-primary-foreground rounded-xl py-2 text-sm font-medium disabled:opacity-50"
        >
          {create.isPending ? "Saving..." : "Save Log"}
        </button>
      </div>
    </div>
  );
}

function LogCard({ log, colorIndex }: { log: any; colorIndex: number }) {
  const LOG_ICONS_TYPED = LOG_ICONS as Record<string, string>;
  const icon = LOG_ICONS_TYPED[log.logType] ?? "📋";
  const nameParts = (log.studentName as string)?.split(" ") ?? ["?", "?"];
  return (
    <div className="bg-card border border-card-border rounded-2xl p-4 shadow-xs">
      <div className="flex items-start gap-3">
        <Avatar firstName={nameParts[0]} lastName={nameParts[1] ?? "?"} size="sm" colorIndex={colorIndex} />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold text-foreground">{log.studentName}</span>
            <span className="text-base">{icon}</span>
            <span className="text-xs font-medium text-muted-foreground capitalize">{log.logType}</span>
          </div>
          <div className="text-xs text-muted-foreground mt-1">
            {log.feedAmount && <span>{log.feedAmount}oz {log.feedType} · </span>}
            {log.mood && <span className="capitalize">{log.mood} · </span>}
            {log.napDuration && <span>{log.napDuration}min nap · </span>}
            {fmtTimestampFull(log.loggedAt)}
          </div>
          {log.notes && <p className="text-xs text-foreground/70 mt-1 italic">{log.notes}</p>}
        </div>
      </div>
    </div>
  );
}
