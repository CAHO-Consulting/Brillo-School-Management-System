import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useI18n } from "@/lib/i18n";
import { toast } from "@/hooks/use-toast";
import { Plus, Trash2, UserCheck } from "lucide-react";
import type { AuthorizedPickup } from "@workspace/api-client-react";

export function AuthorizedPickupsSection({ studentId, pickups }: {
  studentId: number;
  pickups: AuthorizedPickup[];
}) {
  const { t } = useI18n();
  const qc = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: "", relationship: "", idFileName: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [removingId, setRemovingId] = useState<number | null>(null);

  const invalidate = () => qc.invalidateQueries({ queryKey: ["/api/students/detail", studentId] });

  const addPickup = useMutation({
    mutationFn: async () => {
      const errs: Record<string, string> = {};
      if (!form.name.trim())         errs.name         = t("profile.pickup_err_name");
      if (!form.relationship.trim()) errs.relationship = t("profile.pickup_err_relationship");
      if (!form.idFileName.trim())   errs.idFileName   = t("profile.pickup_err_id");
      if (Object.keys(errs).length) { setErrors(errs); throw new Error("validation"); }
      setErrors({});
      const res = await fetch(`/api/students/${studentId}/authorized-pickups`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: form.name.trim(), relationship: form.relationship.trim(), idFileName: form.idFileName.trim() }),
      });
      if (!res.ok) throw new Error("failed");
    },
    onSuccess: () => {
      toast({ title: t("profile.pickup_added") });
      setForm({ name: "", relationship: "", idFileName: "" });
      setShowForm(false);
      invalidate();
    },
    onError: (e: Error) => {
      if (e?.message !== "validation") toast({ title: t("profile.pickup_add_failed"), variant: "destructive" });
    },
  });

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

  const INPUT = "w-full bg-background border border-border rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30";

  return (
    <section>
      <div className="flex items-center justify-between mb-2">
        <h3 className="text-xs font-bold text-primary uppercase tracking-wider">{t("students.authorized_pickups")}</h3>
        <button onClick={() => setShowForm((v) => !v)} className="flex items-center gap-1 text-xs font-medium text-primary hover:underline">
          <Plus className="w-3.5 h-3.5" />{t("students.add_pickup")}
        </button>
      </div>

      {showForm && (
        <div className="bg-muted border border-border rounded-2xl p-4 mb-3 space-y-3">
          <div>
            <label className="text-xs font-medium text-foreground block mb-1">{t("profile.pickup_name_label")}</label>
            <input value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} placeholder={t("profile.pickup_name_placeholder")} className={INPUT} />
            {errors.name && <p className="text-xs text-destructive mt-1">{errors.name}</p>}
          </div>
          <div>
            <label className="text-xs font-medium text-foreground block mb-1">{t("profile.pickup_relationship_label")}</label>
            <input value={form.relationship} onChange={(e) => setForm((f) => ({ ...f, relationship: e.target.value }))} placeholder={t("profile.pickup_relationship_placeholder")} className={INPUT} />
            {errors.relationship && <p className="text-xs text-destructive mt-1">{errors.relationship}</p>}
          </div>
          <div>
            <label className="text-xs font-medium text-foreground block mb-1">{t("students.add_pickup_id_label")}</label>
            <input value={form.idFileName} onChange={(e) => setForm((f) => ({ ...f, idFileName: e.target.value }))} placeholder={t("students.add_pickup_id_placeholder")} className={INPUT} />
            {errors.idFileName && <p className="text-xs text-destructive mt-1">{errors.idFileName}</p>}
          </div>
          <div className="flex gap-2">
            <button onClick={() => addPickup.mutate()} disabled={addPickup.isPending} className="flex-1 bg-primary text-primary-foreground text-sm font-medium py-2 rounded-xl disabled:opacity-60">
              {addPickup.isPending ? t("profile.pickup_submitting") : t("profile.pickup_submit")}
            </button>
            <button onClick={() => { setShowForm(false); setErrors({}); setForm({ name: "", relationship: "", idFileName: "" }); }} className="px-4 bg-muted border border-border text-sm rounded-xl text-muted-foreground">
              {t("common.cancel")}
            </button>
          </div>
        </div>
      )}

      {pickups.length === 0 && !showForm ? (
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
