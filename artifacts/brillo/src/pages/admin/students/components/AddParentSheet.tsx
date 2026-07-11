import { useState, useEffect } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useI18n } from "@/lib/i18n";
import { toast } from "@/hooks/use-toast";
import { X } from "lucide-react";
import type { AddParentBody } from "@workspace/api-client-react";
import { Field } from "@/components/FormField";

const INPUT_CLS = "w-full bg-muted border border-border rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30";

export function AddParentSheet({ studentId, onClose }: { studentId: number; onClose: () => void }) {
  const { t } = useI18n();
  const qc = useQueryClient();

  const [firstName,    setFirstName]    = useState("");
  const [lastName,     setLastName]     = useState("");
  const [email,        setEmail]        = useState("");
  const [phone,        setPhone]        = useState("");
  const [relationship, setRelationship] = useState("");
  const [errors,       setErrors]       = useState<Record<string, string>>({});

  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose]);

  const mutation = useMutation({
    mutationFn: async (body: AddParentBody) => {
      const res = await fetch(`/api/students/${studentId}/parents`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error("failed");
      return res.json();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["/api/students/detail", studentId] });
      toast({ title: t("students.toast_parent_added") });
      onClose();
    },
    onError: () => toast({ title: t("students.toast_parent_add_failed"), variant: "destructive" }),
  });

  function validate() {
    const errs: Record<string, string> = {};
    if (!firstName.trim())    errs.firstName    = t("students.err_first_name");
    if (!lastName.trim())     errs.lastName      = t("students.err_last_name");
    if (!email.trim())        errs.email         = t("students.err_email");
    if (!phone.trim())        errs.phone         = t("students.err_phone");
    if (!relationship.trim()) errs.relationship  = t("students.err_relationship");
    setErrors(errs);
    return Object.keys(errs).length === 0;
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!validate()) return;
    mutation.mutate({ firstName: firstName.trim(), lastName: lastName.trim(), email: email.trim(), phone: phone.trim(), relationship: relationship.trim() });
  }

  return (
    <div className="fixed inset-0 z-50 flex flex-col justify-end">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-background rounded-t-3xl shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex justify-center pt-3 pb-1"><div className="w-10 h-1 rounded-full bg-border" /></div>
        <div className="flex items-center justify-between px-5 pb-4 pt-2 border-b border-border">
          <h2 className="text-base font-semibold text-foreground">{t("students.new_parent")}</h2>
          <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-accent transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="px-5 py-4 space-y-4 pb-8">
          <div className="grid grid-cols-2 gap-3">
            <Field label={t("students.form_first_name")} error={errors.firstName}>
              <input value={firstName} onChange={(e) => setFirstName(e.target.value)} className={INPUT_CLS} />
            </Field>
            <Field label={t("students.form_last_name")} error={errors.lastName}>
              <input value={lastName} onChange={(e) => setLastName(e.target.value)} className={INPUT_CLS} />
            </Field>
          </div>
          <Field label={t("students.form_relationship")} error={errors.relationship}>
            <input value={relationship} placeholder="e.g. Mother, Father, Guardian" onChange={(e) => setRelationship(e.target.value)} className={INPUT_CLS} />
          </Field>
          <Field label={t("students.form_email")} error={errors.email}>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={INPUT_CLS} />
          </Field>
          <Field label={t("students.form_phone")} error={errors.phone}>
            <input type="tel" value={phone} placeholder="(512) 555-0100" onChange={(e) => setPhone(e.target.value)} className={INPUT_CLS} />
          </Field>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="flex-1 py-2.5 rounded-xl border border-border text-sm font-medium hover:bg-accent transition-colors">
              {t("common.cancel")}
            </button>
            <button type="submit" disabled={mutation.isPending} className="flex-1 py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 disabled:opacity-60 transition-colors">
              {mutation.isPending ? t("students.form_submitting") : t("students.parent_submit")}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
