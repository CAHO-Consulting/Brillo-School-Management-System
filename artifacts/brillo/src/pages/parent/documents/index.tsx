import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Upload, Plus } from "lucide-react";
import { EmptyState } from "@/components/EmptyState";
import { ChildSelector } from "@/components/parent/ChildSelector";
import { useI18n } from "@/lib/i18n";
import type { Document } from "@workspace/api-client-react";
import { PARENT_ID, type ChildSummary } from "./constants";
import { docStatus } from "./helpers";
import { DocumentCard } from "./components/DocumentCard";
import { UploadDocumentSheet } from "./components/UploadDocumentSheet";

export default function ParentDocuments() {
  const { t } = useI18n();
  const [uploadOpen, setUploadOpen] = useState(false);
  const [selectedChildId, setSelectedChildId] = useState<number | null>(null);

  const { data: children, isLoading: childrenLoading } = useQuery<ChildSummary[]>({
    queryKey: ["/api/parents", PARENT_ID, "students"],
    queryFn: async () => {
      const res = await fetch(`/api/parents/${PARENT_ID}/students`);
      return res.json();
    },
  });

  const activeChildId = selectedChildId ?? children?.[0]?.id ?? null;
  const activeChild = children?.find(c => c.id === activeChildId);
  const multiChild = (children?.length ?? 0) > 1;

  const { data: documents, isLoading } = useQuery({
    queryKey: ["/api/documents", "student", activeChildId],
    queryFn: async () => {
      const res = await fetch(`/api/documents?studentId=${activeChildId}`);
      return res.json() as Promise<Document[]>;
    },
    enabled: activeChildId !== null,
  });

  const activeDocs = documents?.filter(
    (d) => docStatus(d.expirationDate ?? null) !== "expired"
  ) ?? [];

  if (childrenLoading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="text-muted-foreground text-sm">{t("common.loading")}</div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="px-4 md:px-6 py-4 md:py-6 max-w-4xl space-y-4">

        {multiChild && children && (
          <ChildSelector children={children} activeChildId={activeChildId} onSelect={setSelectedChildId} />
        )}

        {/* Section header + upload button */}
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-bold text-primary uppercase tracking-wider">
            {t("docs.childs_documents", { name: activeChild?.firstName ?? "" })}
          </h2>
          <button
            onClick={() => setUploadOpen(true)}
            className="flex items-center gap-1.5 bg-primary text-primary-foreground text-xs font-semibold px-3 py-2 rounded-xl hover:opacity-90 active:scale-[0.98] transition-all"
          >
            <Plus className="w-3.5 h-3.5" />
            {t("billing.upload_doc_btn")}
          </button>
        </div>

        {/* Document list — only non-expired */}
        {isLoading ? (
          <div className="space-y-3">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="bg-card border border-card-border rounded-2xl p-4 animate-pulse h-20" />
            ))}
          </div>
        ) : activeDocs.length > 0 ? (
          <div className="space-y-3">
            {activeDocs.map((doc) => (
              <DocumentCard key={doc.id} doc={doc} />
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center gap-4 py-12">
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

      {activeChildId !== null && (
        <UploadDocumentSheet
          open={uploadOpen}
          onClose={() => setUploadOpen(false)}
          studentId={activeChildId}
          studentFirstName={activeChild?.firstName ?? ""}
        />
      )}
    </div>
  );
}
