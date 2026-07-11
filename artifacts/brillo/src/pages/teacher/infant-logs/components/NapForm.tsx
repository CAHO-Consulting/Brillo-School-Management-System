import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useI18n } from "@/lib/i18n";
import { toast } from "@/hooks/use-toast";
import { FloatingInput } from "@/components/FloatingInput";
import type { Student } from "@workspace/api-client-react";
import { StudentChips } from "./StudentChips";
import { SaveBtn } from "./SaveBtn";

export function NapForm({ students, staffId, onSuccess }: {
  students: Student[];
  staffId: number;
  onSuccess: () => void;
}) {
  const { t } = useI18n();
  const [studentId, setStudentId] = useState<number | null>(null);
  const [duration, setDuration]   = useState("");
  const [notes, setNotes]         = useState("");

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
