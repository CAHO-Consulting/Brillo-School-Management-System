import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useI18n } from "@/lib/i18n";
import { toast } from "@/hooks/use-toast";
import { FloatingTextarea } from "@/components/FloatingInput";
import type { Student } from "@workspace/api-client-react";
import { StudentChips } from "./StudentChips";
import { SaveBtn } from "./SaveBtn";

export function ActivityForm({ students, staffId, onSuccess }: {
  students: Student[];
  staffId: number;
  onSuccess: () => void;
}) {
  const { t } = useI18n();
  const [studentId, setStudentId] = useState<number | null>(null);
  const [content, setContent]     = useState("");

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
