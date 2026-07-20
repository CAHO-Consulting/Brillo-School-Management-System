import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { ShieldCheck, IdCard, Trash2, Plus } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { useI18n } from "@/lib/i18n";
import type { AuthorizedPickup } from "@workspace/api-client-react";
import { card } from "../constants";
import { SectionLabel } from "./SectionLabel";

export function AuthorizedPickupsSection({ pickups, isLoading, studentId, onAdd }: {
  pickups: AuthorizedPickup[];
  isLoading: boolean;
  studentId: number;
  onAdd: () => void;
}) {
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const [removingPickupId, setRemovingPickupId] = useState<number | null>(null);

  async function removePickup(pickupId: number) {
    setRemovingPickupId(pickupId);
    try {
      const res = await fetch(`/api/authorized-pickups/${pickupId}`, { method: "DELETE" });
      if (!res.ok) throw new Error();
      await queryClient.invalidateQueries({ queryKey: ["/api/students", studentId] });
      toast({ title: t("profile.pickup_removed") });
    } catch {
      toast({ title: t("profile.pickup_remove_failed"), variant: "destructive" });
    } finally {
      setRemovingPickupId(null);
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <SectionLabel>{t("profile.authorized_pickups")}</SectionLabel>
        <button
          onClick={onAdd}
          className="flex items-center gap-1.5 bg-primary text-primary-foreground text-xs font-semibold px-3 py-2 rounded-xl hover:opacity-90 active:scale-[0.98] transition-all"
        >
          <Plus className="w-3.5 h-3.5" />
          {t("profile.pickup_add_btn")}
        </button>
      </div>
      {isLoading ? (
        <div className={`${card} h-16 animate-pulse`} />
      ) : pickups.length > 0 ? (
        <div className={card}>
          <div className="space-y-3">
            {pickups.map((p, idx) => (
              <div
                key={p.id}
                className={`flex items-center gap-3 ${idx < pickups.length - 1 ? "pb-3 border-b border-card-border" : ""}`}
              >
                <div className="w-9 h-9 rounded-xl bg-amber-50 flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-4 h-4 text-amber-600" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-semibold text-foreground">{p.name}</div>
                  <div className="text-xs text-muted-foreground mt-0.5">{p.relationship}</div>
                  {p.idFileName && (
                    <div className="flex items-center gap-1 mt-1.5">
                      <IdCard className="w-3 h-3 text-primary shrink-0" />
                      <span className="text-[10px] text-primary font-medium truncate">{p.idFileName}</span>
                    </div>
                  )}
                </div>
                <button
                  onClick={() => removePickup(p.id)}
                  disabled={removingPickupId === p.id}
                  aria-label={t("profile.pickup_remove_aria")}
                  className="w-8 h-8 rounded-xl flex items-center justify-center text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors disabled:opacity-40 shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className={`${card} flex items-center justify-between`}>
          <span className="text-sm text-muted-foreground">{t("profile.no_pickups")}</span>
        </div>
      )}
    </div>
  );
}
