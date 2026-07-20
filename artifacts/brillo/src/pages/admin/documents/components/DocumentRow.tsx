import { FileText } from "lucide-react";
import { fmtDate, docStatus } from "@/lib/fmt";
import { StatusBadge } from "@/components/StatusBadge";
import { useI18n } from "@/lib/i18n";
import type { Document } from "@workspace/api-client-react";

export function DocumentRow({ doc }: { doc: Document }) {
  const { t } = useI18n();
  const status = docStatus(doc.expirationDate ?? null);

  return (
    <div className="bg-card border border-card-border rounded-2xl p-4 shadow-xs">
      <div className="flex items-start gap-3">
        <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
          status === "expired" ? "bg-destructive/10" :
          status === "expiring_soon" ? "bg-amber-100" : "bg-primary/10"
        }`}>
          <FileText className={`w-4 h-4 ${
            status === "expired" ? "text-destructive" :
            status === "expiring_soon" ? "text-amber-600" : "text-primary"
          }`} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="text-sm font-semibold text-foreground">{doc.documentType}</div>
              {doc.studentName && (
                <div className="text-xs text-muted-foreground">{doc.studentName}</div>
              )}
            </div>
            <StatusBadge status={status} />
          </div>
          <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground">
            <span>{t("common.uploaded", { date: fmtDate(doc.uploadDate) })}</span>
            {doc.expirationDate && (
              <span>{t("common.expires", { date: fmtDate(doc.expirationDate) })}</span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
