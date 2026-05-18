import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { fmtDate } from "@/lib/fmt";
import { StatusBadge } from "@/components/StatusBadge";
import { FileText, Search } from "lucide-react";
import { EmptyState } from "@/components/EmptyState";
import { useI18n } from "@/lib/i18n";
import type { Document } from "@workspace/api-client-react";

type AdminDocument = Document & { studentName?: string | null };

function docStatus(expirationDate: string | null): string {
  if (!expirationDate) return "valid";
  const exp = new Date(expirationDate + "T00:00:00");
  const now = new Date();
  const daysUntil = Math.ceil((exp.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
  if (daysUntil < 0) return "expired";
  if (daysUntil <= 30) return "expiring_soon";
  return "valid";
}

export default function AdminDocuments() {
  const { t } = useI18n();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | "expiring" | "expired">("all");

  const { data: documents, isLoading } = useQuery({
    queryKey: ["/api/documents"],
    queryFn: async () => {
      const res = await fetch("/api/documents");
      return res.json() as Promise<AdminDocument[]>;
    },
  });

  const filtered = (documents ?? [])
    .filter((d) => {
      if (filter === "expiring") return docStatus(d.expirationDate ?? null) === "expiring_soon";
      if (filter === "expired") return docStatus(d.expirationDate ?? null) === "expired";
      return true;
    })
    .filter((d) =>
      `${d.studentName ?? ""} ${d.documentType} ${d.fileName}`.toLowerCase().includes(search.toLowerCase())
    );

  const filterLabel = (f: string) => {
    if (f === "all") return t("common.all");
    if (f === "expiring") return t("docs.expiring_soon");
    if (f === "expired") return t("docs.expired_filter");
    return f;
  };

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="px-4 md:px-6 py-4 md:py-6 max-w-5xl">
        <div className="relative mb-3">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t("docs.search") || "Search documents..."}
            className="w-full bg-muted border border-border rounded-2xl pl-9 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
          />
        </div>

        <div className="flex gap-2 mb-4">
          {(["all", "expiring", "expired"] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`flex-1 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                filter === f ? "bg-primary text-primary-foreground border-primary" : "bg-muted border-border text-muted-foreground"
              }`}
            >
              {filterLabel(f)}
            </button>
          ))}
        </div>

        <div className="text-xs text-muted-foreground mb-3">
          {filtered.length === 1
            ? t("docs.document_count_one")
            : t("docs.document_count_many", { count: filtered.length })}
        </div>

        {isLoading ? (
          <div className="space-y-3">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="bg-card border border-card-border rounded-2xl p-4 animate-pulse h-20" />
            ))}
          </div>
        ) : filtered.length > 0 ? (
          <div className="space-y-2">
            {filtered.map((doc) => {
              const status = docStatus(doc.expirationDate ?? null);
              return (
                <div key={doc.id} className="bg-card border border-card-border rounded-2xl p-4 shadow-xs">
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
            })}
          </div>
        ) : (
          <EmptyState type="documents" message={t("docs.no_docs_found")} />
        )}
      </div>
    </div>
  );
}
