import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useI18n } from "@/lib/i18n";
import { toast } from "@/hooks/use-toast";
import { FloatingTextarea } from "@/components/FloatingInput";
import type { Student } from "@workspace/api-client-react";
import { StudentChips } from "./StudentChips";
import { SaveBtn } from "./SaveBtn";

export function PhotoForm({ students, staffId, onSuccess }: {
  students: Student[];
  staffId: number;
  onSuccess: () => void;
}) {
  const { t } = useI18n();
  const [studentId, setStudentId] = useState<number | null>(null);
  const [photoUrl, setPhotoUrl]   = useState("");
  const [caption, setCaption]     = useState("");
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
