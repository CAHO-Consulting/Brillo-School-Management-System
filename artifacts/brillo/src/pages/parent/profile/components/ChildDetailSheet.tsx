import { BottomSheet } from "@/components/BottomSheet";
import { fmtDate, initials } from "@/lib/fmt";
import { useI18n } from "@/lib/i18n";
import type { Student } from "@workspace/api-client-react";
import { fmtAge } from "../helpers";

export function ChildDetailSheet({ child, onClose }: { child: Student | null; onClose: () => void }) {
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
