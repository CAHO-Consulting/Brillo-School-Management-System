import { FileText } from "lucide-react";
import { fmtDate } from "@/lib/fmt";
import { StatusBadge } from "@/components/StatusBadge";
import { useI18n } from "@/lib/i18n";
import type { Document } from "@workspace/api-client-react";
import { docStatus } from "../helpers";

export function DocumentCard({ doc }: { doc: Document }) {
  const { t } = useI18n();
  const status = docStatus(doc.expirationDate ?? null);
  const isExpiringSoon = status === "expiring_soon";

  return (
    <div className="bg-card border border-card-border rounded-2xl p-4 shadow-xs">
      <div className="flex items-start gap-3">
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${isExpiringSoon ? "bg-amber-50" : "bg-primary/10"}`}>
          <FileText className={`w-5 h-5 ${isExpiringSoon ? "text-amber-600" : "text-primary"}`} />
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
          </div>
        </div>
      </div>
    </div>
  );
}
