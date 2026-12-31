import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useI18n } from "@/lib/i18n";
import { toast } from "@/hooks/use-toast";
import { Trash2, UserCheck, UserPlus } from "lucide-react";
import type { AuthorizedPickup } from "@workspace/api-client-react";

export function AuthorizedPickupsSection({ studentId, pickups, onAdd }: {
  studentId: number;
  pickups: AuthorizedPickup[];
  onAdd: () => void;
}) {
  const { t } = useI18n();
  const qc = useQueryClient();
  const [removingId, setRemovingId] = useState<number | null>(null);

  const invalidate = () => qc.invalidateQueries({ queryKey: ["/api/students/detail", studentId] });

  const removePickup = useMutation({
    mutationFn: async (pickupId: number) => {
      setRemovingId(pickupId);
      const res = await fetch(`/api/authorized-pickups/${pickupId}`, { method: "DELETE" });
      if (!res.ok) throw new Error("failed");
    },
    onSuccess: () => { toast({ title: t("profile.pickup_removed") }); invalidate(); },
    onError:   () =>   toast({ title: t("profile.pickup_remove_failed"), variant: "destructive" }),
    onSettled: () => setRemovingId(null),
  });

  return (
    <section>
      <div className="flex items-center justify-between mb-2">
        <h3 className="text-xs font-bold text-primary uppercase tracking-wider">{t("students.authorized_pickups")}</h3>
        <button
          onClick={onAdd}
          className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-primary/10 text-primary text-xs font-medium hover:bg-primary/20 transition-colors"
        >
          <UserPlus className="w-3.5 h-3.5" />
          {t("students.add_pickup")}
        </button>
      </div>

      {pickups.length === 0 ? (
        <div className="bg-card border border-card-border rounded-2xl p-4 text-center text-sm text-muted-foreground">
          {t("students.no_pickups")}
        </div>
      ) : (
        <div className="space-y-2">
          {pickups.map((p: AuthorizedPickup) => (
            <div key={p.id} className="bg-card border border-card-border rounded-2xl p-3 flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-secondary/15 flex items-center justify-center shrink-0">
                <UserCheck className="w-4 h-4 text-secondary" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium text-foreground">{p.name}</div>
                <div className="text-xs text-muted-foreground">{p.relationship}{p.idFileName && ` · ${p.idFileName}`}</div>
              </div>
              <button
                onClick={() => removePickup.mutate(p.id)}
                disabled={removingId === p.id}
                aria-label={t("profile.pickup_remove_aria")}
                className="p-1.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors disabled:opacity-40"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
