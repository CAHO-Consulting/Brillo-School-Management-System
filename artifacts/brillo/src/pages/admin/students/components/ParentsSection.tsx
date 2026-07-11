import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Avatar } from "@/components/Avatar";
import { useI18n } from "@/lib/i18n";
import { toast } from "@/hooks/use-toast";
import { Trash2, UserPlus, Mail, Phone } from "lucide-react";
import type { Parent } from "@workspace/api-client-react";

export function ParentsSection({ studentId, parents, onAdd }: {
  studentId: number;
  parents: Parent[];
  onAdd: () => void;
}) {
  const { t } = useI18n();
  const qc = useQueryClient();
  const [removingId, setRemovingId] = useState<number | null>(null);

  const invalidate = () => qc.invalidateQueries({ queryKey: ["/api/students/detail", studentId] });

  const removeParent = useMutation({
    mutationFn: async (parentId: number) => {
      setRemovingId(parentId);
      const res = await fetch(`/api/students/${studentId}/parents/${parentId}`, { method: "DELETE" });
      if (!res.ok) throw new Error("failed");
    },
    onSuccess: () => {
      toast({ title: t("students.toast_parent_removed") });
      setRemovingId(null);
      invalidate();
    },
    onError: () => {
      toast({ title: t("students.toast_parent_remove_failed"), variant: "destructive" });
      setRemovingId(null);
    },
  });

  return (
    <section>
      <div className="flex items-center justify-between mb-2">
        <h3 className="text-xs font-bold text-primary uppercase tracking-wider">{t("students.parents_guardians")}</h3>
        <button
          onClick={onAdd}
          className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-primary/10 text-primary text-xs font-medium hover:bg-primary/20 transition-colors"
        >
          <UserPlus className="w-3.5 h-3.5" />
          {t("students.add_parent")}
        </button>
      </div>

      {parents.length === 0 ? (
        <div className="bg-muted rounded-2xl p-4 text-center text-sm text-muted-foreground">
          {t("students.no_parents")}
        </div>
      ) : (
        <div className="space-y-2">
          {parents.map((p: Parent, i: number) => (
            <div key={p.id} className="bg-card border border-card-border rounded-2xl p-3">
              <div className="flex items-start gap-3">
                <Avatar firstName={p.firstName} lastName={p.lastName} size="sm" colorIndex={i + 2} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="text-sm font-medium text-foreground">{p.firstName} {p.lastName}</div>
                      <div className="text-xs text-muted-foreground capitalize">{p.relationship}</div>
                    </div>
                    <button
                      onClick={() => { if (window.confirm(t("students.parent_unlink_confirm"))) removeParent.mutate(p.id); }}
                      disabled={removingId === p.id}
                      className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors disabled:opacity-40 shrink-0"
                      aria-label="Remove parent"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="flex items-center gap-3 mt-1.5">
                    <a href={`mailto:${p.email}`} className="flex items-center gap-1 text-xs text-muted-foreground hover:text-primary transition-colors">
                      <Mail className="w-3 h-3" />{p.email}
                    </a>
                    <a href={`tel:${p.phone}`} className="flex items-center gap-1 text-xs text-muted-foreground hover:text-primary transition-colors">
                      <Phone className="w-3 h-3" />{p.phone}
                    </a>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
