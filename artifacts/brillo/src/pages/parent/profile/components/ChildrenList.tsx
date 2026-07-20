import { ChevronRight } from "lucide-react";
import { initials } from "@/lib/fmt";
import { useI18n } from "@/lib/i18n";
import type { Student } from "@workspace/api-client-react";
import { card } from "../constants";
import { SectionLabel } from "./SectionLabel";

export function ChildrenList({ children, isLoading, onSelect }: {
  children: Student[];
  isLoading: boolean;
  onSelect: (child: Student) => void;
}) {
  const { t } = useI18n();

  return (
    <div className="space-y-3">
      <SectionLabel>{t("profile.my_children")}</SectionLabel>
      {isLoading ? (
        <div className="space-y-2">
          {[...Array(2)].map((_, i) => (
            <div key={i} className={`${card} h-16 animate-pulse`} />
          ))}
        </div>
      ) : children.length > 0 ? (
        <div className={card}>
          {children.map((child, idx) => (
            <button
              key={child.id}
              onClick={() => onSelect(child)}
              className={`w-full flex items-center gap-3 text-left hover:bg-muted/60 active:bg-muted rounded-xl px-1 py-2 transition-colors ${
                idx < children.length - 1 ? "border-b border-card-border mb-1 pb-3" : ""
              }`}
            >
              <div className="w-10 h-10 rounded-xl bg-primary/15 flex items-center justify-center shrink-0">
                <span className="text-sm font-bold text-primary">
                  {initials(child.firstName, child.lastName)}
                </span>
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-semibold text-foreground">
                  {child.firstName} {child.lastName}
                </div>
                <div className="text-xs text-muted-foreground mt-0.5">{child.classroomName}</div>
              </div>
              <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
