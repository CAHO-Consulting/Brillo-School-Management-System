import { Phone, Mail } from "lucide-react";
import { initials } from "@/lib/fmt";
import { useI18n } from "@/lib/i18n";
import type { Parent } from "@workspace/api-client-react";
import { PARENT_ID, card } from "../constants";
import { SectionLabel } from "./SectionLabel";

export function LinkedParentsSection({ parents, isLoading }: { parents: Parent[]; isLoading: boolean }) {
  const { t } = useI18n();

  return (
    <div className="space-y-3">
      <SectionLabel>{t("profile.linked_parents")}</SectionLabel>
      {isLoading ? (
        <div className={`${card} h-20 animate-pulse`} />
      ) : parents.length > 0 ? (
        <div className="space-y-2.5">
          {parents.map((p) => (
            <div key={p.id} className={card}>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-secondary/15 flex items-center justify-center shrink-0">
                  <span className="text-sm font-bold text-secondary">
                    {initials(p.firstName, p.lastName)}
                  </span>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-semibold text-foreground">
                      {p.firstName} {p.lastName}
                    </span>
                    {p.id === PARENT_ID && (
                      <span className="text-[10px] font-bold bg-primary/10 text-primary px-1.5 py-0.5 rounded-full">
                        {t("profile.me_badge")}
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-muted-foreground mt-0.5">{p.relationship}</div>
                </div>
              </div>
              <div className="mt-3 space-y-1.5">
                {p.phone && (
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <Phone className="w-3.5 h-3.5 shrink-0" />
                    <span>{p.phone}</span>
                  </div>
                )}
                {p.email && (
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <Mail className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{p.email}</span>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className={`${card} text-sm text-muted-foreground`}>—</div>
      )}
    </div>
  );
}
