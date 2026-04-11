import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { fmtDate } from "@/lib/fmt";
import { StatusBadge } from "@/components/StatusBadge";
import { BottomSheet } from "@/components/BottomSheet";
import { toast } from "@/hooks/use-toast";
import {
  FileText, Upload, Syringe, Phone, Stethoscope,
  ClipboardList, Camera, Plus,
} from "lucide-react";
import { EmptyState } from "@/components/EmptyState";
import { useI18n } from "@/lib/i18n";

const PARENT_ID = 1;
const STUDENT_ID = 1;
const STUDENT_FIRST_NAME = "Luna";

function docStatus(expirationDate: string | null): string {
  if (!expirationDate) return "valid";
  const exp = new Date(expirationDate + "T00:00:00");
  const now = new Date();
  const daysUntil = Math.ceil((exp.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
  if (daysUntil < 0) return "expired";
  if (daysUntil <= 30) return "expiring_soon";
  return "valid";
}

export default function ParentDocuments() {
  const { t } = useI18n();
  const [uploadOpen, setUploadOpen] = useState(false);

  const { data: documents, isLoading } = useQuery({
    queryKey: ["/api/documents", "student", STUDENT_ID],
    queryFn: async () => {
      const res = await fetch(`/api/documents?studentId=${STUDENT_ID}`);
      return res.json() as Promise<any[]>;
    },
  });

  const activeDocs = documents?.filter(
    (d) => docStatus(d.expirationDate) !== "expired"
  ) ?? [];

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="px-4 md:px-6 py-4 md:py-6 max-w-4xl space-y-4">

        {/* Section header + upload button */}
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-bold text-primary uppercase tracking-wider">
            {t("docs.childs_documents", { name: STUDENT_FIRST_NAME })}
          </h2>
          <button
            onClick={() => setUploadOpen(true)}
            className="flex items-center gap-1.5 bg-primary text-primary-foreground text-xs font-semibold px-3 py-2 rounded-xl hover:opacity-90 active:scale-[0.98] transition-all"
          >
            <Plus className="w-3.5 h-3.5" />
            {t("billing.upload_doc_btn")}
          </button>
        </div>

        {/* Document list — only non-expired */}
        {isLoading ? (
          <div className="space-y-3">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="bg-card border border-card-border rounded-2xl p-4 animate-pulse h-20" />
            ))}
          </div>
        ) : activeDocs.length > 0 ? (
          <div className="space-y-3">
            {activeDocs.map((doc: any) => {
              const status = docStatus(doc.expirationDate);
              return (
                <div key={doc.id} className="bg-card border border-card-border rounded-2xl p-4 shadow-xs">
                  <div className="flex items-start gap-3">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${status === "expiring_soon" ? "bg-amber-50" : "bg-primary/10"}`}>
                      <FileText className={`w-5 h-5 ${status === "expiring_soon" ? "text-amber-600" : "text-primary"}`} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-foreground truncate">{doc.documentType}</div>
                          <div className="text-xs text-muted-foreground mt-0.5 truncate">{doc.fileName}</div>
                        </div>
                        <StatusBadge status={status} />
                      </div>
                      <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground flex-wrap">
                        <span>{t("common.uploaded", { date: fmtDate(doc.uploadDate) })}</span>
                        {doc.expirationDate && (
                          <span className={status === "expiring_soon" ? "text-amber-600 font-medium" : ""}>
                            {t("common.expires", { date: fmtDate(doc.expirationDate) })}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : !isLoading ? (
          <div className="flex flex-col items-center gap-4 py-12">
            <EmptyState type="documents" message={t("docs.no_documents")} />
            <button
              onClick={() => setUploadOpen(true)}
              className="flex items-center gap-2 border border-dashed border-primary/40 text-primary text-sm font-medium px-4 py-3 rounded-2xl hover:bg-primary/5 transition-colors"
            >
              <Upload className="w-4 h-4" />
              {t("billing.upload_doc_btn")}
            </button>
          </div>
        ) : null}

      </div>

      <UploadDocumentSheet open={uploadOpen} onClose={() => setUploadOpen(false)} />
    </div>
  );
}

/* ── Upload Document Sheet ──────────────────────────────────────── */

const DOC_TYPES = [
  { key: "immunization",  icon: Syringe,       labelKey: "billing.upload_type_immunization" },
  { key: "emergency",     icon: Phone,          labelKey: "billing.upload_type_emergency" },
  { key: "physical",      icon: Stethoscope,    labelKey: "billing.upload_type_physical" },
  { key: "enrollment",    icon: ClipboardList,  labelKey: "billing.upload_type_enrollment" },
  { key: "photo_release", icon: Camera,         labelKey: "billing.upload_type_photo_release" },
  { key: "other",         icon: FileText,       labelKey: "billing.upload_type_other" },
] as const;

type DocTypeKey = typeof DOC_TYPES[number]["key"];

const DOC_TYPE_LABELS: Record<DocTypeKey, string> = {
  immunization:  "Immunization Record",
  emergency:     "Emergency Contact",
  physical:      "Physical Exam",
  enrollment:    "Enrollment Agreement",
  photo_release: "Photo Release",
  other:         "Other",
};

function UploadDocumentSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const [docType, setDocType] = useState<DocTypeKey | null>(null);
  const [fileName, setFileName] = useState("");
  const [expiryDate, setExpiryDate] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<{ type?: string; name?: string }>({});

  const reset = () => {
    setDocType(null);
    setFileName("");
    setExpiryDate("");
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
      const res = await fetch(`/api/students/${STUDENT_ID}/documents`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          uploadedById: PARENT_ID,
          uploadedByType: "parent",
          fileName: fileName.trim(),
          fileUrl: null,
          documentType: DOC_TYPE_LABELS[docType!],
          expirationDate: expiryDate || null,
        }),
      });
      if (!res.ok) throw new Error();
      await queryClient.invalidateQueries({ queryKey: ["/api/documents", "student", STUDENT_ID] });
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
      description={t("billing.upload_doc_desc", { name: STUDENT_FIRST_NAME })}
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

        {/* Expiry date */}
        <div>
          <label className="text-xs font-bold text-primary uppercase tracking-wider block mb-2">
            {t("billing.upload_expiry_label")}
          </label>
          <input
            type="date"
            value={expiryDate}
            onChange={(e) => setExpiryDate(e.target.value)}
            className="w-full bg-muted border border-transparent rounded-xl px-4 py-3 text-sm text-foreground outline-none focus:ring-2 focus:ring-primary/40"
          />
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
