import { useQuery } from "@tanstack/react-query";
import { fmtDate } from "@/lib/fmt";
import { StatusBadge } from "@/components/StatusBadge";
import { FileText } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import type { Document } from "@workspace/api-client-react";
import { docStatus } from "../helpers";

export function DocsTab({ studentId }: { studentId: number }) {
  const { t } = useI18n();

  const { data: docs, isLoading } = useQuery({
    queryKey: ["/api/students/documents", studentId],
    queryFn: async () => {
      const res = await fetch(`/api/students/${studentId}/documents`);
      return res.json() as Promise<Document[]>;
    },
  });

  if (isLoading) {
    return (
      <div className="space-y-2">
        {[...Array(3)].map((_, i) => (
          <div key={i} className="bg-card border border-card-border rounded-2xl p-4 animate-pulse h-16" />
        ))}
      </div>
    );
  }

  if (!docs || docs.length === 0) {
    return (
      <div className="bg-card border border-card-border rounded-2xl p-6 text-center text-sm text-muted-foreground">
        {t("students.no_documents")}
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {docs.map((doc: Document) => {
        const status = docStatus(doc.expirationDate ?? null);
        return (
          <div key={doc.id} className="bg-card border border-card-border rounded-2xl p-4 flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
              <FileText className="w-4 h-4 text-primary" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-sm font-medium text-foreground">{doc.documentType}</span>
                <StatusBadge status={status} />
              </div>
              <div className="text-xs text-muted-foreground mt-0.5">{doc.fileName}</div>
              <div className="text-xs text-muted-foreground">
                {t("docs.uploaded")}: {fmtDate(doc.uploadDate)}
                {doc.expirationDate && <> · {t("docs.expires")}: {fmtDate(doc.expirationDate ?? null)}</>}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
