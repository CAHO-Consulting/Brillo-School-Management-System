import { ShieldCheck } from "lucide-react";
import { useI18n } from "@/lib/i18n";

export function InitiateAdminCard({ studentName, isPending, onClick }: {
  studentName: string;
  isPending: boolean;
  onClick: () => void;
}) {
  const { t } = useI18n();

  return (
    <button
      onClick={onClick}
      disabled={isPending}
      className="w-full bg-card border border-dashed border-amber-300 rounded-2xl p-4 shadow-xs text-left hover:bg-amber-50/50 transition-colors mb-2 disabled:opacity-60"
    >
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-full bg-amber-50 border border-amber-200 flex items-center justify-center shrink-0">
          <ShieldCheck className="w-5 h-5 text-amber-400" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="font-semibold text-sm text-foreground">{t("messages.administration")}</span>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-700">
              {t("messages.role_admin")}
            </span>
          </div>
          <p className="text-sm text-muted-foreground mt-0.5">
            {t("messages.re_student", { name: studentName })}
          </p>
          <p className="text-xs text-amber-600 font-medium mt-0.5">{t("messages.start_admin_thread")}</p>
        </div>
      </div>
    </button>
  );
}
