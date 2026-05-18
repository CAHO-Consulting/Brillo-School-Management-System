import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Phone, Mail, ShieldCheck, Trash2, IdCard, Paperclip,
  FileText, Upload, Syringe, Stethoscope,
  ClipboardList, Camera, Plus, ChevronRight,
} from "lucide-react";
import { fmtDate } from "@/lib/fmt";
import { StatusBadge } from "@/components/StatusBadge";
import { BottomSheet } from "@/components/BottomSheet";
import { EmptyState } from "@/components/EmptyState";
import { toast } from "@/hooks/use-toast";
import { useI18n } from "@/lib/i18n";
import type { Student, StudentProfile, Parent, AuthorizedPickup, Document } from "@workspace/api-client-react";

// Fields returned by API but not yet documented in the OpenAPI spec
type AuthorizedPickupView = AuthorizedPickup & { idFileName?: string | null };

const PARENT_ID = 1;
const STUDENT_ID = 1;
const STUDENT_FIRST_NAME = "Luna";

/* ── helpers ─────────────────────────────────────────────────────── */

function fmtAge(dob: string, t: (k: string, p?: Record<string, string | number>) => string): string {
  const birth = new Date(dob);
  const now = new Date();
  const totalMonths =
    (now.getFullYear() - birth.getFullYear()) * 12 +
    (now.getMonth() - birth.getMonth());
  const years = Math.floor(totalMonths / 12);
  const months = totalMonths % 12;
  if (years === 0) return t("profile.age_months", { months });
  if (months === 0) return t("profile.age_years", { years });
  return t("profile.age_years_months", { years, months });
}

function initials(first: string, last: string) {
  return `${first[0] ?? ""}${last[0] ?? ""}`.toUpperCase();
}

function docStatus(expirationDate: string | null): string {
  if (!expirationDate) return "valid";
  const exp = new Date(expirationDate + "T00:00:00");
  const now = new Date();
  const daysUntil = Math.ceil((exp.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
  if (daysUntil < 0) return "expired";
  if (daysUntil <= 30) return "expiring_soon";
  return "valid";
}

/* ── section label ───────────────────────────────────────────────── */

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="text-xs font-bold text-primary uppercase tracking-wider">
      {children}
    </h2>
  );
}

/* ── main component ──────────────────────────────────────────────── */

export default function ParentProfile() {
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const [uploadOpen, setUploadOpen] = useState(false);
  const [addPickupOpen, setAddPickupOpen] = useState(false);
  const [removingPickupId, setRemovingPickupId] = useState<number | null>(null);
  const [selectedChild, setSelectedChild] = useState<Student | null>(null);

  const { data: children, isLoading: childrenLoading } = useQuery({
    queryKey: ["/api/parents", PARENT_ID, "students"],
    queryFn: async () => {
      const res = await fetch(`/api/parents/${PARENT_ID}/students`);
      return res.json() as Promise<Student[]>;
    },
  });

  const { data: student, isLoading } = useQuery({
    queryKey: ["/api/students", STUDENT_ID],
    queryFn: async () => {
      const res = await fetch(`/api/students/${STUDENT_ID}`);
      return res.json() as Promise<StudentProfile>;
    },
  });

  const { data: documents, isLoading: docsLoading } = useQuery({
    queryKey: ["/api/documents", "student", STUDENT_ID],
    queryFn: async () => {
      const res = await fetch(`/api/documents?studentId=${STUDENT_ID}`);
      return res.json() as Promise<Document[]>;
    },
  });

  const activeDocs = documents?.filter(
    (d) => docStatus(d.expirationDate ?? null) !== "expired"
  ) ?? [];

  async function removePickup(pickupId: number) {
    setRemovingPickupId(pickupId);
    try {
      const res = await fetch(`/api/authorized-pickups/${pickupId}`, { method: "DELETE" });
      if (!res.ok) throw new Error();
      await queryClient.invalidateQueries({ queryKey: ["/api/students", STUDENT_ID] });
      toast({ title: t("profile.pickup_removed") });
    } catch {
      toast({ title: t("profile.pickup_remove_failed"), variant: "destructive" });
    } finally {
      setRemovingPickupId(null);
    }
  }

  const card = "bg-card border border-card-border rounded-2xl p-4 shadow-xs";

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="px-4 md:px-6 py-4 md:py-6 max-w-4xl space-y-6">

        {/* ── My Children ────────────────────────────────────────── */}
        <div className="space-y-3">
          <SectionLabel>{t("profile.my_children")}</SectionLabel>
          {childrenLoading ? (
            <div className="space-y-2">
              {[...Array(2)].map((_, i) => (
                <div key={i} className={`${card} h-16 animate-pulse`} />
              ))}
            </div>
          ) : (children ?? []).length > 0 ? (
            <div className={card}>
              {children!.map((child: Student, idx: number) => (
                <button
                  key={child.id}
                  onClick={() => setSelectedChild(child)}
                  className={`w-full flex items-center gap-3 text-left hover:bg-muted/60 active:bg-muted rounded-xl px-1 py-2 transition-colors ${
                    idx < children!.length - 1 ? "border-b border-card-border mb-1 pb-3" : ""
                  }`}
                >
                  <div className="w-10 h-10 rounded-xl bg-primary/15 flex items-center justify-center shrink-0">
                    <span className="text-sm font-bold text-primary">
                      {initials(child.firstName, child.lastName)}
                    </span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-semibold text-foreground">
                      {child.firstName} {child.lastName}
                    </div>
                    <div className="text-xs text-muted-foreground mt-0.5">{child.classroomName}</div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />
                </button>
              ))}
            </div>
          ) : null}
        </div>

        {/* ── Linked Parents ─────────────────────────────────────── */}
        <div className="space-y-3">
          <SectionLabel>{t("profile.linked_parents")}</SectionLabel>
          {isLoading ? (
            <div className={`${card} h-20 animate-pulse`} />
          ) : (student?.parents ?? []).length > 0 ? (
            <div className="space-y-2.5">
              {student!.parents.map((p: Parent) => (
                <div key={p.id} className={card}>
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-secondary/15 flex items-center justify-center shrink-0">
                      <span className="text-sm font-bold text-secondary">
                        {initials(p.firstName, p.lastName)}
                      </span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-semibold text-foreground">
                          {p.firstName} {p.lastName}
                        </span>
                        {p.id === PARENT_ID && (
                          <span className="text-[10px] font-bold bg-primary/10 text-primary px-1.5 py-0.5 rounded-full">
                            {t("profile.me_badge")}
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-muted-foreground mt-0.5">{p.relationship}</div>
                    </div>
                  </div>
                  <div className="mt-3 space-y-1.5">
                    {p.phone && (
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <Phone className="w-3.5 h-3.5 shrink-0" />
                        <span>{p.phone}</span>
                      </div>
                    )}
                    {p.email && (
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <Mail className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{p.email}</span>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className={`${card} text-sm text-muted-foreground`}>—</div>
          )}
        </div>

        {/* ── Authorized Pickups ─────────────────────────────────── */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <SectionLabel>{t("profile.authorized_pickups")}</SectionLabel>
            <button
              onClick={() => setAddPickupOpen(true)}
              className="flex items-center gap-1.5 bg-primary text-primary-foreground text-xs font-semibold px-3 py-2 rounded-xl hover:opacity-90 active:scale-[0.98] transition-all"
            >
              <Plus className="w-3.5 h-3.5" />
              {t("profile.pickup_add_btn")}
            </button>
          </div>
          {isLoading ? (
            <div className={`${card} h-16 animate-pulse`} />
          ) : (student?.authorizedPickups ?? []).length > 0 ? (
            <div className={card}>
              <div className="space-y-3">
                {student!.authorizedPickups.map((p: AuthorizedPickupView, idx: number) => (
                  <div
                    key={p.id}
                    className={`flex items-center gap-3 ${idx < student!.authorizedPickups.length - 1 ? "pb-3 border-b border-card-border" : ""}`}
                  >
                    <div className="w-9 h-9 rounded-xl bg-amber-50 flex items-center justify-center shrink-0">
                      <ShieldCheck className="w-4 h-4 text-amber-600" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-semibold text-foreground">{p.name}</div>
                      <div className="text-xs text-muted-foreground mt-0.5">{p.relationship}</div>
                      {p.idFileName && (
                        <div className="flex items-center gap-1 mt-1.5">
                          <IdCard className="w-3 h-3 text-primary shrink-0" />
                          <span className="text-[10px] text-primary font-medium truncate">{p.idFileName}</span>
                        </div>
                      )}
                    </div>
                    <button
                      onClick={() => removePickup(p.id)}
                      disabled={removingPickupId === p.id}
                      aria-label={t("profile.pickup_remove_aria")}
                      className="w-8 h-8 rounded-xl flex items-center justify-center text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors disabled:opacity-40 shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className={`${card} flex items-center justify-between`}>
              <span className="text-sm text-muted-foreground">{t("profile.no_pickups")}</span>
            </div>
          )}
        </div>

        {/* ── Documents ──────────────────────────────────────────── */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <SectionLabel>{t("docs.childs_documents", { name: STUDENT_FIRST_NAME })}</SectionLabel>
            <button
              onClick={() => setUploadOpen(true)}
              className="flex items-center gap-1.5 bg-primary text-primary-foreground text-xs font-semibold px-3 py-2 rounded-xl hover:opacity-90 active:scale-[0.98] transition-all"
            >
              <Plus className="w-3.5 h-3.5" />
              {t("billing.upload_doc_btn")}
            </button>
          </div>

          {docsLoading ? (
            <div className="space-y-3">
              {[...Array(2)].map((_, i) => (
                <div key={i} className={`${card} h-20 animate-pulse`} />
              ))}
            </div>
          ) : activeDocs.length > 0 ? (
            <div className="space-y-3">
              {activeDocs.map((doc: Document) => {
                const status = docStatus(doc.expirationDate ?? null);
                return (
                  <div key={doc.id} className={card}>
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
                        <div className="mt-2 text-xs text-muted-foreground">
                          {t("common.uploaded", { date: fmtDate(doc.uploadDate) })}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="flex flex-col items-center gap-4 py-10">
              <EmptyState type="documents" message={t("docs.no_documents")} />
              <button
                onClick={() => setUploadOpen(true)}
                className="flex items-center gap-2 border border-dashed border-primary/40 text-primary text-sm font-medium px-4 py-3 rounded-2xl hover:bg-primary/5 transition-colors"
              >
                <Upload className="w-4 h-4" />
                {t("billing.upload_doc_btn")}
              </button>
            </div>
          )}
        </div>

      </div>

      <UploadDocumentSheet open={uploadOpen} onClose={() => setUploadOpen(false)} />
      <AddPickupSheet open={addPickupOpen} onClose={() => setAddPickupOpen(false)} />
      <ChildDetailSheet child={selectedChild} onClose={() => setSelectedChild(null)} />
    </div>
  );
}

/* ── Child Detail Sheet ──────────────────────────────────────────── */

function ChildDetailSheet({ child, onClose }: { child: Student | null; onClose: () => void }) {
  const { t } = useI18n();
  if (!child) return null;
  return (
    <BottomSheet
      open={!!child}
      onOpenChange={(o) => { if (!o) onClose(); }}
      title={`${child.firstName} ${child.lastName}`}
      description={child.classroomName}
    >
      <div className="space-y-5 pt-1">
        {/* Avatar */}
        <div className="flex justify-center">
          <div className="w-20 h-20 rounded-3xl bg-primary/15 flex items-center justify-center">
            <span className="text-2xl font-bold text-primary">
              {initials(child.firstName, child.lastName)}
            </span>
          </div>
        </div>

        {/* Info grid */}
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-muted rounded-2xl px-4 py-3">
            <div className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
              {t("profile.child_detail_age")}
            </div>
            <div className="text-sm font-semibold text-foreground mt-1">
              {fmtAge(child.dateOfBirth, t)}
            </div>
          </div>
          <div className="bg-muted rounded-2xl px-4 py-3">
            <div className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
              {t("profile.classroom")}
            </div>
            <div className="text-sm font-semibold text-foreground mt-1 truncate">
              {child.classroomName || "—"}
            </div>
          </div>
          <div className="bg-muted rounded-2xl px-4 py-3">
            <div className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
              {t("profile.child_detail_dob")}
            </div>
            <div className="text-sm font-semibold text-foreground mt-1">
              {fmtDate(child.dateOfBirth)}
            </div>
          </div>
          <div className="bg-muted rounded-2xl px-4 py-3">
            <div className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
              {t("profile.enrolled")}
            </div>
            <div className="text-sm font-semibold text-foreground mt-1">
              {child.enrollmentDate ? fmtDate(child.enrollmentDate) : "—"}
            </div>
          </div>
        </div>
      </div>
    </BottomSheet>
  );
}

/* ── Upload Document Sheet ───────────────────────────────────────── */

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
      const res = await fetch(`/api/students/${STUDENT_ID}/documents`, {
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

/* ── Add Pickup Sheet ────────────────────────────────────────────── */

function AddPickupSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const [name, setName] = useState("");
  const [relationship, setRelationship] = useState("");
  const [idFileName, setIdFileName] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<{ name?: string; relationship?: string; id?: string }>({});

  const reset = () => {
    setName("");
    setRelationship("");
    setIdFileName("");
    setErrors({});
    setSubmitting(false);
  };

  const handleClose = () => { reset(); onClose(); };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setIdFileName(file.name);
      setErrors((ev) => ({ ...ev, id: undefined }));
    }
  };

  const handleSubmit = async () => {
    const errs: { name?: string; relationship?: string; id?: string } = {};
    if (!name.trim()) errs.name = t("profile.pickup_err_name");
    if (!relationship.trim()) errs.relationship = t("profile.pickup_err_relationship");
    if (!idFileName.trim()) errs.id = t("profile.pickup_err_id");
    if (Object.keys(errs).length) { setErrors(errs); return; }

    setSubmitting(true);
    try {
      const res = await fetch(`/api/students/${STUDENT_ID}/authorized-pickups`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim(), relationship: relationship.trim(), idFileName: idFileName.trim() }),
      });
      if (!res.ok) throw new Error();
      await queryClient.invalidateQueries({ queryKey: ["/api/students", STUDENT_ID] });
      toast({ title: t("profile.pickup_added") });
      handleClose();
    } catch {
      toast({ title: t("profile.pickup_add_failed"), variant: "destructive" });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <BottomSheet
      open={open}
      onOpenChange={(o) => { if (!o) handleClose(); }}
      title={t("profile.pickup_sheet_title")}
      description={t("profile.pickup_sheet_desc", { name: STUDENT_FIRST_NAME })}
    >
      <div className="space-y-4 pt-1">
        {/* Name */}
        <div>
          <label className="text-xs font-bold text-primary uppercase tracking-wider block mb-2">
            {t("profile.pickup_name_label")}
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => { setName(e.target.value); setErrors((ev) => ({ ...ev, name: undefined })); }}
            placeholder={t("profile.pickup_name_placeholder")}
            className={`w-full bg-muted rounded-xl px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground outline-none focus:ring-2 focus:ring-primary/40 border ${errors.name ? "border-destructive" : "border-transparent"}`}
          />
          {errors.name && <p className="text-xs text-destructive mt-1">{errors.name}</p>}
        </div>

        {/* Relationship */}
        <div>
          <label className="text-xs font-bold text-primary uppercase tracking-wider block mb-2">
            {t("profile.pickup_relationship_label")}
          </label>
          <input
            type="text"
            value={relationship}
            onChange={(e) => { setRelationship(e.target.value); setErrors((ev) => ({ ...ev, relationship: undefined })); }}
            placeholder={t("profile.pickup_relationship_placeholder")}
            className={`w-full bg-muted rounded-xl px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground outline-none focus:ring-2 focus:ring-primary/40 border ${errors.relationship ? "border-destructive" : "border-transparent"}`}
          />
          {errors.relationship && <p className="text-xs text-destructive mt-1">{errors.relationship}</p>}
        </div>

        {/* Government-issued ID (required) */}
        <div>
          <label className="text-xs font-bold text-primary uppercase tracking-wider block mb-2">
            {t("profile.pickup_id_label")}
            <span className="ml-1 text-destructive">*</span>
          </label>
          <input
            type="file"
            accept="image/*,.pdf"
            onChange={handleFileChange}
            className="hidden"
            id="pickup-id-file"
          />
          <label
            htmlFor="pickup-id-file"
            className={`flex items-center gap-3 w-full bg-muted rounded-xl px-4 py-3 cursor-pointer border transition-colors ${
              errors.id ? "border-destructive" : idFileName ? "border-primary/40 bg-primary/5" : "border-transparent hover:border-primary/20"
            }`}
          >
            {idFileName ? (
              <>
                <IdCard className="w-4.5 h-4.5 text-primary shrink-0" />
                <span className="text-sm text-foreground font-medium truncate flex-1">{idFileName}</span>
                <span className="text-xs text-primary font-semibold shrink-0">{t("profile.pickup_id_change")}</span>
              </>
            ) : (
              <>
                <Paperclip className="w-4.5 h-4.5 text-muted-foreground shrink-0" />
                <span className="text-sm text-muted-foreground flex-1">{t("profile.pickup_id_placeholder")}</span>
              </>
            )}
          </label>
          <p className="text-[10px] text-muted-foreground mt-1.5">{t("profile.pickup_id_hint")}</p>
          {errors.id && <p className="text-xs text-destructive mt-1">{errors.id}</p>}
        </div>

        <button
          onClick={handleSubmit}
          disabled={submitting}
          className="w-full bg-primary text-primary-foreground rounded-2xl py-3.5 text-sm font-semibold disabled:opacity-60 hover:opacity-90 transition-opacity"
        >
          {submitting ? t("profile.pickup_submitting") : t("profile.pickup_submit")}
        </button>
      </div>
    </BottomSheet>
  );
}
