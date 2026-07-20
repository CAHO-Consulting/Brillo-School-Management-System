import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { docStatus } from "@/lib/fmt";
import { EmptyState } from "@/components/EmptyState";
import { useI18n } from "@/lib/i18n";
import type { Document } from "@workspace/api-client-react";
import type { DocumentFilter } from "./constants";
import { SearchInput } from "./components/SearchInput";
import { FilterTabs } from "./components/FilterTabs";
import { DocumentRow } from "./components/DocumentRow";

export default function AdminDocuments() {
  const { t } = useI18n();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<DocumentFilter>("all");

  const { data: documents, isLoading } = useQuery({
    queryKey: ["/api/documents"],
    queryFn: async () => {
      const res = await fetch("/api/documents");
      return res.json() as Promise<Document[]>;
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

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="px-4 md:px-6 py-4 md:py-6 max-w-5xl">
        <SearchInput value={search} onChange={setSearch} />
        <FilterTabs filter={filter} onChange={setFilter} />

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
            {filtered.map((doc) => (
              <DocumentRow key={doc.id} doc={doc} />
            ))}
          </div>
        ) : (
          <EmptyState type="documents" message={t("docs.no_docs_found")} />
        )}
      </div>
    </div>
  );
}
