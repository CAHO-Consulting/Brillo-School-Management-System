import { useI18n } from "@/lib/i18n";
import { DOCUMENT_FILTERS, FILTER_LABEL_KEYS, type DocumentFilter } from "../constants";

export function FilterTabs({ filter, onChange }: { filter: DocumentFilter; onChange: (f: DocumentFilter) => void }) {
  const { t } = useI18n();

  return (
    <div className="flex gap-2 mb-4">
      {DOCUMENT_FILTERS.map((f) => (
        <button
          key={f}
          onClick={() => onChange(f)}
          className={`flex-1 py-1.5 rounded-full text-xs font-medium border transition-colors ${
            filter === f ? "bg-primary text-primary-foreground border-primary" : "bg-muted border-border text-muted-foreground"
          }`}
        >
          {t(FILTER_LABEL_KEYS[f])}
        </button>
      ))}
    </div>
  );
}
