import { useState, useEffect } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { today } from "@/lib/fmt";
import { toast } from "@/hooks/use-toast";
import { useI18n } from "@/lib/i18n";
import { X } from "lucide-react";
import type { Classroom, CreateStaffBody, CreateStaffBodyRole } from "@workspace/api-client-react";
import { ROLE_VALUES, roleLabelKey } from "../constants";
import { Field, INPUT_CLS } from "./shared";

export function NewStaffSheet({ classrooms, onClose }: { classrooms: Classroom[]; onClose: () => void }) {
  const { t } = useI18n();
  const qc = useQueryClient();

  const [firstName,  setFirstName]  = useState("");
  const [lastName,   setLastName]   = useState("");
  const [email,      setEmail]      = useState("");
  const [phone,      setPhone]      = useState("");
  const [role,       setRole]       = useState<CreateStaffBodyRole>("teacher");
  const [classroomId, setClassroomId] = useState("");
  const [startDate,  setStartDate]  = useState(today());
  const [errors,     setErrors]     = useState<Record<string, string>>({});

  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose]);

  const mutation = useMutation({
    mutationFn: async (body: CreateStaffBody) => {
      const res = await fetch("/api/staff", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["/api/staff"] });
      toast({ title: t("staff.toast_added") });
      onClose();
    },
    onError: () => toast({ title: t("staff.toast_add_failed"), variant: "destructive" }),
  });

  function validate() {
    const errs: Record<string, string> = {};
    if (!firstName.trim()) errs.firstName = t("staff.err_first_name");
    if (!lastName.trim())  errs.lastName  = t("staff.err_last_name");
    if (!email.trim() || !/\S+@\S+\.\S+/.test(email)) errs.email = t("staff.err_email");
    if (!phone.trim())     errs.phone     = t("staff.err_phone");
    if (!startDate)        errs.startDate = t("staff.err_start_date");
    setErrors(errs);
    return Object.keys(errs).length === 0;
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!validate()) return;
    mutation.mutate({
      firstName: firstName.trim(),
      lastName:  lastName.trim(),
      email:     email.trim(),
      phone:     phone.trim(),
      role,
      classroomId: classroomId ? parseInt(classroomId, 10) : null,
      startDate,
    });
  }

  return (
    <div className="fixed inset-0 z-30 flex flex-col justify-end">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />

      <div className="relative bg-background rounded-t-3xl shadow-2xl max-h-[92dvh] flex flex-col overflow-hidden">
        <div className="px-5 pt-4 pb-3 border-b border-border shrink-0">
          <div className="w-10 h-1 bg-border rounded-full mx-auto mb-4" />
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-foreground" style={{ fontFamily: "Fraunces, serif" }}>
              {t("staff.new_staff")}
            </h2>
            <button
              onClick={onClose}
              className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-accent transition-colors text-muted-foreground"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto flex-1 px-5 py-4 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Field label={t("staff.first_name")} error={errors.firstName}>
              <input value={firstName} onChange={(e) => setFirstName(e.target.value)} placeholder="Elena" className={INPUT_CLS} />
            </Field>
            <Field label={t("staff.last_name")} error={errors.lastName}>
              <input value={lastName} onChange={(e) => setLastName(e.target.value)} placeholder="Voss" className={INPUT_CLS} />
            </Field>
          </div>

          <Field label={t("staff.email")} error={errors.email}>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="elena@sunrisemontessori.com" className={INPUT_CLS} />
          </Field>

          <Field label={t("staff.phone")} error={errors.phone}>
            <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="(512) 555-0000" className={INPUT_CLS} />
          </Field>

          <Field label={t("staff.role_label")} error={errors.role}>
            <select value={role} onChange={(e) => setRole(e.target.value as CreateStaffBodyRole)} className={INPUT_CLS}>
              {ROLE_VALUES.map((r) => (
                <option key={r} value={r}>{t(roleLabelKey(r))}</option>
              ))}
            </select>
          </Field>

          <Field label={t("staff.classroom_optional")}>
            <select value={classroomId} onChange={(e) => setClassroomId(e.target.value)} className={INPUT_CLS}>
              <option value="">—</option>
              {classrooms.map((c: Classroom) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </Field>

          <Field label={t("staff.start_date")} error={errors.startDate}>
            <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className={INPUT_CLS} />
          </Field>

          <button
            type="submit"
            disabled={mutation.isPending}
            className="w-full py-3 rounded-2xl bg-primary text-primary-foreground font-semibold text-sm hover:bg-primary/90 disabled:opacity-60 transition-colors mt-2"
          >
            {mutation.isPending ? t("common.loading") : t("staff.add_staff")}
          </button>

          <div className="pb-safe h-4" />
        </form>
      </div>
    </div>
  );
}
