import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { IdCard, Paperclip } from "lucide-react";
import { BottomSheet } from "@/components/BottomSheet";
import { toast } from "@/hooks/use-toast";
import { useI18n } from "@/lib/i18n";

export function AddPickupSheet({ open, onClose, studentId, studentFirstName }: {
  open: boolean;
  onClose: () => void;
  studentId: number;
  studentFirstName: string;
}) {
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
      const res = await fetch(`/api/students/${studentId}/authorized-pickups`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim(), relationship: relationship.trim(), idFileName: idFileName.trim() }),
      });
      if (!res.ok) throw new Error();
      await queryClient.invalidateQueries({ queryKey: ["/api/students", studentId] });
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
      description={t("profile.pickup_sheet_desc", { name: studentFirstName })}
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
