import { useQuery } from "@tanstack/react-query";
import { fmtDate } from "@/lib/fmt";
import { StatusBadge } from "@/components/StatusBadge";
import { FileText } from "lucide-react";

const PARENT_STUDENT_ID = 1; // Luna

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
  const { data: documents, isLoading } = useQuery({
    queryKey: ["/api/documents", "student", PARENT_STUDENT_ID],
    queryFn: async () => {
      const res = await fetch(`/api/documents?studentId=${PARENT_STUDENT_ID}`);
      return res.json() as Promise<any[]>;
    },
  });

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="px-4 py-4">
        <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">Luna's Documents</h2>

        {isLoading ? (
          <div className="space-y-3">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="bg-card border border-card-border rounded-2xl p-4 animate-pulse h-20" />
            ))}
          </div>
        ) : documents && documents.length > 0 ? (
          <div className="space-y-3">
            {documents.map((doc: any) => (
              <div key={doc.id} className="bg-card border border-card-border rounded-2xl p-4 shadow-xs">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center shrink-0">
                    <FileText className="w-5 h-5 text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-sm font-semibold text-foreground">{doc.documentType}</div>
                        <div className="text-xs text-muted-foreground mt-0.5">{doc.fileName}</div>
                      </div>
                      <StatusBadge status={docStatus(doc.expirationDate)} />
                    </div>
                    <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
                      <span>Uploaded {fmtDate(doc.uploadDate)}</span>
                      {doc.expirationDate && (
                        <span>Expires {fmtDate(doc.expirationDate)}</span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-12 text-muted-foreground text-sm">
            <FileText className="w-8 h-8 mx-auto mb-2 opacity-30" />
            No documents on file
          </div>
        )}
      </div>
    </div>
  );
}
