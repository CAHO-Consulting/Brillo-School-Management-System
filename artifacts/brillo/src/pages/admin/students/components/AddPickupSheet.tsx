import { useState, useEffect } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useI18n } from "@/lib/i18n";
import { toast } from "@/hooks/use-toast";
import { X } from "lucide-react";
import { Field } from "@/components/FormField";

const INPUT_CLS = "w-full bg-muted border border-border rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30";

export function AddPickupSheet({ studentId, onClose }: { studentId: number; onClose: () => void }) {
  const { t } = useI18n();
  const qc = useQueryClient();

  const [name,         setName]         = useState("");
  const [relationship, setRelationship] = useState("");
  const [idFileName,   setIdFileName]   = useState("");
  const [errors,       setErrors]       = useState<Record<string, string>>({});

  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose]);

  const mutation = useMutation({
    mutationFn: async (body: { name: string; relationship: string; idFileName: string }) => {
      const res = await fetch(`/api/students/${studentId}/authorized-pickups`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error("failed");
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["/api/students/detail", studentId] });
      toast({ title: t("profile.pickup_added") });
      onClose();
    },
    onError: () => toast({ title: t("profile.pickup_add_failed"), variant: "destructive" }),
  });

  function validate() {
    const errs: Record<string, string> = {};
    if (!name.trim())         errs.name         = t("profile.pickup_err_name");
    if (!relationship.trim()) errs.relationship = t("profile.pickup_err_relationship");
    if (!idFileName.trim())   errs.idFileName   = t("students.add_pickup_err_id");
    setErrors(errs);
    return Object.keys(errs).length === 0;
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!validate()) return;
    mutation.mutate({ name: name.trim(), relationship: relationship.trim(), idFileName: idFileName.trim() });
  }

  return (
    <div className="fixed inset-0 z-50 flex flex-col justify-end">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-background rounded-t-3xl shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex justify-center pt-3 pb-1"><div className="w-10 h-1 rounded-full bg-border" /></div>
        <div className="flex items-center justify-between px-5 pb-4 pt-2 border-b border-border">
          <h2 className="text-base font-semibold text-foreground">{t("profile.pickup_sheet_title")}</h2>
          <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-accent transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="px-5 py-4 space-y-4 pb-8">
          <Field label={t("profile.pickup_name_label")} error={errors.name} required>
            <input aria-required="true" value={name} placeholder={t("profile.pickup_name_placeholder")} onChange={(e) => setName(e.target.value)} className={INPUT_CLS} />
          </Field>
          <Field label={t("profile.pickup_relationship_label")} error={errors.relationship} required>
            <input aria-required="true" value={relationship} placeholder={t("profile.pickup_relationship_placeholder")} onChange={(e) => setRelationship(e.target.value)} className={INPUT_CLS} />
          </Field>
          <Field label={t("students.add_pickup_id_label")} error={errors.idFileName} required>
            <input aria-required="true" value={idFileName} placeholder={t("students.add_pickup_id_placeholder")} onChange={(e) => setIdFileName(e.target.value)} className={INPUT_CLS} />
          </Field>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="flex-1 py-2.5 rounded-xl border border-border text-sm font-medium hover:bg-accent transition-colors">
              {t("common.cancel")}
            </button>
            <button type="submit" disabled={mutation.isPending} className="flex-1 py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 disabled:opacity-60 transition-colors">
              {mutation.isPending ? t("profile.pickup_submitting") : t("profile.pickup_submit")}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
