import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "@/hooks/use-toast";
import { useI18n } from "@/lib/i18n";
import { Megaphone } from "lucide-react";
import type { Classroom } from "@workspace/api-client-react";

const TARGET_OPTIONS: { value: "all_families" | "all_staff" | "classroom"; labelKey: string }[] = [
  { value: "all_families", labelKey: "messages.announce_all_families" },
  { value: "all_staff",    labelKey: "messages.announce_all_staff" },
  { value: "classroom",    labelKey: "messages.announce_classroom" },
];

export function ComposeAnnouncementSheet({ staffId, onDone }: { staffId: number; onDone: () => void }) {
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
