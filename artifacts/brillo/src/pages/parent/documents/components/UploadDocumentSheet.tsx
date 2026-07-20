import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { BottomSheet } from "@/components/BottomSheet";
import { toast } from "@/hooks/use-toast";
import { useI18n } from "@/lib/i18n";
import { PARENT_ID, DOC_TYPES, DOC_TYPE_LABELS, type DocTypeKey } from "../constants";

export function UploadDocumentSheet({ open, onClose, studentId, studentFirstName }: {
  open: boolean;
  onClose: () => void;
  studentId: number;
  studentFirstName: string;
}) {
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const [docType, setDocType] = useState<DocTypeKey | null>(null);
  const [fileName, setFileName] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<{ type?: string; name?: string }>({});

  const reset = () => {
    setDocType(null);
    setFileName("");
    setErrors({});
    setSubmitting(false);
  };

  const handleClose = () => { reset(); onClose(); };

  const handleSubmit = async () => {
    const errs: { type?: string; name?: string } = {};
    if (!docType) errs.type = t("billing.upload_err_type");
    if (!fileName.trim()) errs.name = t("billing.upload_err_name");
    if (Object.keys(errs).length) { setErrors(errs); return; }

    setSubmitting(true);
    try {
      const res = await fetch(`/api/students/${studentId}/documents`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          uploadedById: PARENT_ID,
          uploadedByType: "parent",
          fileName: fileName.trim(),
          fileUrl: null,
          documentType: DOC_TYPE_LABELS[docType!],
          expirationDate: null,
        }),
      });
      if (!res.ok) throw new Error();
      await queryClient.invalidateQueries({ queryKey: ["/api/documents", "student", studentId] });
      toast({ title: t("billing.upload_success") });
      handleClose();
    } catch {
      toast({ title: t("billing.upload_failed"), variant: "destructive" });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <BottomSheet
      open={open}
      onOpenChange={(o) => { if (!o) handleClose(); }}
      title={t("billing.upload_doc_title")}
      description={t("billing.upload_doc_desc", { name: studentFirstName })}
    >
      <div className="space-y-5 pt-1">

        {/* Document type grid */}
        <div>
          <p className="text-xs font-bold text-primary uppercase tracking-wider mb-3">{t("billing.upload_type_label")}</p>
          <div className="grid grid-cols-2 gap-2">
            {DOC_TYPES.map(({ key, icon: Icon, labelKey }) => {
              const active = docType === key;
              return (
                <button
                  key={key}
                  onClick={() => { setDocType(key); setErrors((e) => ({ ...e, type: undefined })); }}
                  className={`flex items-center gap-2.5 px-3 py-3 rounded-2xl border text-left transition-colors ${
                    active
                      ? "bg-primary/10 border-primary text-primary"
                      : "bg-card border-card-border text-foreground hover:bg-muted"
                  }`}
                >
                  <Icon className={`w-4 h-4 shrink-0 ${active ? "text-primary" : "text-muted-foreground"}`} />
                  <span className="text-xs font-medium leading-tight">{t(labelKey)}</span>
                </button>
              );
            })}
          </div>
          {errors.type && <p className="text-xs text-destructive mt-1.5">{errors.type}</p>}
        </div>

        {/* File name */}
        <div>
          <label className="text-xs font-bold text-primary uppercase tracking-wider block mb-2">
            {t("billing.upload_filename_label")}
          </label>
          <input
            type="text"
            value={fileName}
            onChange={(e) => { setFileName(e.target.value); setErrors((ev) => ({ ...ev, name: undefined })); }}
            placeholder={t("billing.upload_filename_placeholder")}
            className={`w-full bg-muted rounded-xl px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground outline-none focus:ring-2 focus:ring-primary/40 border ${errors.name ? "border-destructive" : "border-transparent"}`}
          />
          {errors.name && <p className="text-xs text-destructive mt-1">{errors.name}</p>}
        </div>

        {/* Submit */}
        <button
          onClick={handleSubmit}
          disabled={submitting}
          className="w-full bg-primary text-primary-foreground rounded-2xl py-3.5 text-sm font-semibold disabled:opacity-60 hover:opacity-90 transition-opacity"
        >
          {submitting ? t("billing.upload_submitting") : t("billing.upload_submit")}
        </button>

      </div>
    </BottomSheet>
  );
}
