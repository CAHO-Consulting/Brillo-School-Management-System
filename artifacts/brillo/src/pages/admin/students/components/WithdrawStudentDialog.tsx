import { useState, useEffect } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useI18n } from "@/lib/i18n";
import { useRole } from "@/lib/role";
import { toast } from "@/hooks/use-toast";
import { X } from "lucide-react";
import type { WithdrawStudentBody } from "@workspace/api-client-react";
import { Field, INPUT_CLS } from "@/components/FormField";
import { ROLE_TO_STAFF_ID } from "@/pages/admin/staff/constants";

export function WithdrawStudentDialog({ studentId, onClose }: {
  studentId: number;
  onClose: () => void;
}) {
  const { t } = useI18n();
  const { role } = useRole();
  const qc = useQueryClient();
  const staffId = ROLE_TO_STAFF_ID[role] ?? 5;

  const [withdrawalDate, setWithdrawalDate] = useState(new Date().toISOString().split("T")[0]);
  const [reason,         setReason]         = useState("");
  const [errors,         setErrors]         = useState<Record<string, string>>({});

  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose]);

  const mutation = useMutation({
    mutationFn: async (body: WithdrawStudentBody) => {
      const res = await fetch(`/api/students/${studentId}/withdraw`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["/api/students"] });
      qc.invalidateQueries({ queryKey: ["/api/students/detail", studentId] });
      toast({ title: t("students.toast_withdrawn") });
      onClose();
    },
    onError: () => toast({ title: t("students.toast_withdraw_failed"), variant: "destructive" }),
  });

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!withdrawalDate) { setErrors({ withdrawalDate: t("students.err_withdraw_date") }); return; }
    setErrors({});
    mutation.mutate({ staffId, withdrawalDate, reason: reason.trim() || undefined });
  }

  return (
    <div className="fixed inset-0 z-50 flex flex-col justify-end">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-background rounded-t-3xl shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex justify-center pt-3 pb-1">
          <div className="w-10 h-1 rounded-full bg-border" />
        </div>
        <div className="flex items-center justify-between px-5 pb-4 pt-2 border-b border-border">
          <h2 className="text-base font-semibold text-foreground">{t("students.withdraw_confirm_title")}</h2>
          <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-accent transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="px-5 py-4 space-y-4 pb-8">
          <p className="text-sm text-muted-foreground">{t("students.withdraw_confirm_body")}</p>
          <Field label={t("students.withdraw_date_label")} error={errors.withdrawalDate}>
            <input
              type="date"
              value={withdrawalDate}
              max={new Date().toISOString().split("T")[0]}
              onChange={(e) => setWithdrawalDate(e.target.value)}
              className={INPUT_CLS}
            />
          </Field>
          <Field label={t("students.withdraw_reason_label")}>
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder={t("students.withdraw_reason_placeholder")}
              rows={3}
              className={INPUT_CLS}
            />
          </Field>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="flex-1 py-2.5 rounded-xl border border-border text-sm font-medium hover:bg-accent transition-colors">
              {t("common.cancel")}
            </button>
            <button type="submit" disabled={mutation.isPending} className="flex-1 py-2.5 rounded-xl bg-destructive text-destructive-foreground text-sm font-medium hover:bg-destructive/90 disabled:opacity-60 transition-colors">
              {mutation.isPending ? t("students.withdraw_submitting") : t("students.withdraw_submit")}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
