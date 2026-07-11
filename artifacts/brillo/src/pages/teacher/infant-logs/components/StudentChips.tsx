import { useI18n } from "@/lib/i18n";
import type { Student } from "@workspace/api-client-react";

export function StudentChips({ students, selected, onToggle }: {
  students: Student[];
  selected: number | null;
  onToggle: (id: number) => void;
}) {
  const { t } = useI18n();

  return (
    <div>
      <label className="text-xs font-semibold text-muted-foreground mb-2 block">{t("logs.student")}</label>
      <div className="flex flex-wrap gap-2">
        {students.map((s: Student) => (
          <button
            key={s.id}
            onClick={() => onToggle(s.id)}
            className={`px-3 py-1.5 rounded-full text-sm font-medium border transition-colors ${
              selected === s.id
                ? "bg-primary text-primary-foreground border-primary"
                : "bg-card border-border text-muted-foreground"
            }`}
          >
            {s.firstName}
          </button>
        ))}
      </div>
    </div>
  );
}
