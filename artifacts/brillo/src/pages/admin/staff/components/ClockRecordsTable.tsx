import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { fmtTimestampFull } from "@/lib/fmt";
import { toast } from "@/hooks/use-toast";
import { useI18n } from "@/lib/i18n";
import { Pencil, Check, X } from "lucide-react";
import type { ClockRecord } from "@workspace/api-client-react";
import { toDatetimeLocal } from "../helpers";

export function ClockRecordsTable({ staffId, editorId }: { staffId: number; editorId: number }) {
  const { t } = useI18n();
  const qc = useQueryClient();
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editIn, setEditIn] = useState("");
  const [editOut, setEditOut] = useState("");

  const { data: records, isLoading } = useQuery({
    queryKey: ["/api/staff/clock-records", staffId],
    queryFn: async () => {
      const res = await fetch(`/api/staff/${staffId}/clock-records?weeks=4`);
      return res.json() as Promise<ClockRecord[]>;
    },
  });

  const saveRecord = useMutation({
    mutationFn: async (id: number) => {
      const res = await fetch(`/api/clock-records/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clockIn:  new Date(editIn).toISOString(),
          clockOut: editOut ? new Date(editOut).toISOString() : null,
          editedById: editorId,
        }),
      });
      if (!res.ok) throw new Error("failed");
      return res.json();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["/api/staff/clock-records", staffId] });
      qc.invalidateQueries({ queryKey: ["/api/staff/hours", staffId] });
      toast({ title: t("staff.record_saved") });
      setEditingId(null);
    },
    onError: () => toast({ title: t("staff.record_save_failed"), variant: "destructive" }),
  });

  function startEdit(r: ClockRecord) {
    setEditingId(r.id);
    setEditIn(toDatetimeLocal(r.clockIn));
    setEditOut(r.clockOut ? toDatetimeLocal(r.clockOut) : "");
  }

  if (isLoading) {
    return (
      <section>
        <h3 className="text-xs font-bold text-primary uppercase tracking-wider mb-2">
          {t("staff.clock_records")}
        </h3>
        <div className="bg-card border border-card-border rounded-2xl h-28 animate-pulse" />
      </section>
    );
  }

  return (
    <section className="pb-8">
      <h3 className="text-xs font-bold text-primary uppercase tracking-wider mb-2">
        {t("staff.clock_records")}
      </h3>

      {!records || records.length === 0 ? (
        <div className="bg-muted rounded-2xl p-4 text-center text-sm text-muted-foreground">
          {t("staff.no_records")}
        </div>
      ) : (
        <div className="bg-card border border-card-border rounded-2xl overflow-hidden">
          <div className="grid grid-cols-[1fr_1fr_auto_auto] gap-2 px-4 py-2.5 bg-muted border-b border-border text-xs font-semibold text-muted-foreground">
            <span>{t("staff.clock_in")}</span>
            <span>{t("staff.clock_out")}</span>
            <span>{t("staff.duration")}</span>
            <span />
          </div>

          {records.map((r: ClockRecord) => {
            const isEditing = editingId === r.id;
            const durationMins = r.totalHours != null ? Math.round(r.totalHours * 60) : null;

            if (isEditing) {
              return (
                <div key={r.id} className="border-t border-border bg-muted/40 p-3 space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <div className="text-xs text-muted-foreground mb-1">{t("staff.clock_in")}</div>
                      <input
                        type="datetime-local"
                        value={editIn}
                        onChange={(e) => setEditIn(e.target.value)}
                        className="w-full bg-background border border-border rounded-xl px-2.5 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-primary/30"
                      />
                    </div>
                    <div>
                      <div className="text-xs text-muted-foreground mb-1">{t("staff.clock_out")}</div>
                      <input
                        type="datetime-local"
                        value={editOut}
                        onChange={(e) => setEditOut(e.target.value)}
                        className="w-full bg-background border border-border rounded-xl px-2.5 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-primary/30"
                      />
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => saveRecord.mutate(r.id)}
                      disabled={saveRecord.isPending}
                      className="flex-1 py-1.5 bg-primary text-primary-foreground rounded-xl text-xs font-medium hover:bg-primary/90 disabled:opacity-60 flex items-center justify-center gap-1"
                    >
                      <Check className="w-3 h-3" /> {t("common.save")}
                    </button>
                    <button
                      onClick={() => setEditingId(null)}
                      className="flex-1 py-1.5 border border-border rounded-xl text-xs hover:bg-accent transition-colors flex items-center justify-center gap-1"
                    >
                      <X className="w-3 h-3" /> {t("common.cancel")}
                    </button>
                  </div>
                </div>
              );
            }

            return (
              <div
                key={r.id}
                className="grid grid-cols-[1fr_1fr_auto_auto] items-center gap-2 px-4 py-2.5 border-t border-border hover:bg-accent/30 transition-colors"
              >
                <div className="text-xs text-foreground leading-snug">{fmtTimestampFull(r.clockIn)}</div>
                <div className="text-xs leading-snug">
                  {r.clockOut ? (
                    <span className="text-foreground">{fmtTimestampFull(r.clockOut)}</span>
                  ) : (
                    <span className="text-amber-600 font-medium">{t("staff.still_clocked_in")}</span>
                  )}
                </div>
                <div className="text-xs text-muted-foreground whitespace-nowrap">
                  {durationMins != null ? `${Math.floor(durationMins / 60)}h ${durationMins % 60}m` : "—"}
                </div>
                <div className="flex items-center gap-1">
                  {r.editedBy && (
                    <span className="text-[10px] text-amber-700 bg-amber-50 border border-amber-200 rounded px-1 py-0.5">
                      {t("staff.edited_badge")}
                    </span>
                  )}
                  <button
                    onClick={() => startEdit(r)}
                    className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-accent text-muted-foreground hover:text-foreground transition-colors"
                    aria-label="Edit record"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
