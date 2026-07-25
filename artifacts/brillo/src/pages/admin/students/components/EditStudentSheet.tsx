import { useState, useEffect } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useI18n } from "@/lib/i18n";
import { toast } from "@/hooks/use-toast";
import { X } from "lucide-react";
import type { Classroom, Student, UpdateStudentBody } from "@workspace/api-client-react";
import { Field, INPUT_CLS } from "@/components/FormField";

export function EditStudentSheet({ student, classrooms, onClose }: {
  student: Student;
  classrooms: Classroom[];
  onClose: () => void;
}) {
  const { t } = useI18n();
  const qc = useQueryClient();

  const [firstName,      setFirstName]      = useState(student.firstName);
  const [lastName,       setLastName]       = useState(student.lastName);
  const [dob,            setDob]            = useState(student.dateOfBirth);
  const [classroomId,    setClassroomId]    = useState(String(student.classroomId));
  const [enrollmentDate, setEnrollmentDate] = useState(student.enrollmentDate);
  const [errors,         setErrors]         = useState<Record<string, string>>({});

  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose]);

  const mutation = useMutation({
    mutationFn: async (body: UpdateStudentBody) => {
      const res = await fetch(`/api/students/${student.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["/api/students"] });
      qc.invalidateQueries({ queryKey: ["/api/students/detail", student.id] });
      toast({ title: t("students.toast_updated") });
      onClose();
    },
    onError: () => toast({ title: t("students.toast_update_failed"), variant: "destructive" }),
  });

  function validate() {
    const errs: Record<string, string> = {};
    if (!firstName.trim())   errs.firstName      = t("students.err_first_name");
    if (!lastName.trim())    errs.lastName        = t("students.err_last_name");
    if (!dob)                errs.dob             = t("students.err_dob");
    if (!classroomId)        errs.classroomId     = t("students.err_classroom");
    if (!enrollmentDate)     errs.enrollmentDate  = t("students.err_enrollment");
    setErrors(errs);
    return Object.keys(errs).length === 0;
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!validate()) return;
    mutation.mutate({
      firstName: firstName.trim(),
      lastName:  lastName.trim(),
      dateOfBirth: dob,
      classroomId: parseInt(classroomId),
      enrollmentDate,
    });
  }

  return (
    <div className="fixed inset-0 z-50 flex flex-col justify-end">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-background rounded-t-3xl shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex justify-center pt-3 pb-1">
          <div className="w-10 h-1 rounded-full bg-border" />
        </div>
        <div className="flex items-center justify-between px-5 pb-4 pt-2 border-b border-border">
          <h2 className="text-base font-semibold text-foreground">{t("students.edit_student")}</h2>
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
          <Field label={t("students.form_dob")} error={errors.dob}>
            <input type="date" value={dob} max={new Date().toISOString().split("T")[0]} onChange={(e) => setDob(e.target.value)} className={INPUT_CLS} />
          </Field>
          <Field label={t("students.form_classroom")} error={errors.classroomId}>
            <select value={classroomId} onChange={(e) => setClassroomId(e.target.value)} className={INPUT_CLS}>
              <option value="">—</option>
              {classrooms.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </Field>
          <Field label={t("students.form_enrollment")} error={errors.enrollmentDate}>
            <input type="date" value={enrollmentDate} onChange={(e) => setEnrollmentDate(e.target.value)} className={INPUT_CLS} />
          </Field>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="flex-1 py-2.5 rounded-xl border border-border text-sm font-medium hover:bg-accent transition-colors">
              {t("common.cancel")}
            </button>
            <button type="submit" disabled={mutation.isPending} className="flex-1 py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 disabled:opacity-60 transition-colors">
              {mutation.isPending ? t("students.form_submitting_edit") : t("students.form_submit_edit")}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
