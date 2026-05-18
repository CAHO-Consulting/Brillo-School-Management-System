import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "@/hooks/use-toast";
import { Settings } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import type { SchoolSettings } from "@workspace/api-client-react";

export default function SuperAdminSettings() {
  const { t } = useI18n();
  const qc = useQueryClient();

  const { data: settings, isLoading } = useQuery({
    queryKey: ["/api/school/settings"],
    queryFn: async () => {
      const res = await fetch("/api/school/settings");
      return res.json() as Promise<SchoolSettings>;
    },
  });

  const [form, setForm] = useState({
    name: "",
    address: "",
    timezone: "",
    photoRetentionHours: 48,
    latePickupGraceMinutes: 10,
    paymentReference: "",
  });

  useEffect(() => {
    if (settings) {
      setForm({
        name: settings.name ?? "",
        address: settings.address ?? "",
        timezone: settings.timezone ?? "",
        photoRetentionHours: settings.photoRetentionHours ?? 48,
        latePickupGraceMinutes: settings.latePickupGraceMinutes ?? 10,
        paymentReference: settings.paymentReference ?? "",
      });
    }
  }, [settings]);

  const save = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/school/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (!res.ok) throw new Error("Failed to save");
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["/api/school/settings"] });
      toast({ title: t("settings.toast_saved") });
    },
    onError: () => toast({ title: t("settings.toast_failed"), variant: "destructive" }),
  });

  if (isLoading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="text-muted-foreground text-sm">{t("common.loading")}</div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="px-4 md:px-6 py-4 md:py-6 space-y-4 max-w-4xl">
        <div className="flex items-center gap-2 mb-2">
          <Settings className="w-4 h-4 text-primary" />
          <h2 className="text-sm font-semibold text-foreground">{t("settings.title")}</h2>
        </div>

        <div className="bg-card border border-card-border rounded-2xl p-4 space-y-4">
          <h3 className="text-xs font-bold text-primary uppercase tracking-wider">{t("settings.general")}</h3>

          <Field
            label={t("settings.school_name")}
            value={form.name}
            onChange={(v) => setForm((f) => ({ ...f, name: v }))}
          />
          <Field
            label={t("settings.address")}
            value={form.address}
            onChange={(v) => setForm((f) => ({ ...f, address: v }))}
          />
          <div>
            <label className="text-xs text-muted-foreground mb-1 block">{t("settings.timezone")}</label>
            <select
              value={form.timezone}
              onChange={(e) => setForm((f) => ({ ...f, timezone: e.target.value }))}
              className="w-full bg-muted border border-border rounded-xl px-3 py-2 text-sm"
            >
              <option value="America/Chicago">{t("settings.tz.chicago")}</option>
              <option value="America/New_York">{t("settings.tz.new_york")}</option>
              <option value="America/Denver">{t("settings.tz.denver")}</option>
              <option value="America/Los_Angeles">{t("settings.tz.la")}</option>
            </select>
          </div>
        </div>

        <div className="bg-card border border-card-border rounded-2xl p-4 space-y-4">
          <h3 className="text-xs font-bold text-primary uppercase tracking-wider">{t("settings.policies")}</h3>

          <NumberField
            label={t("settings.photo_retention")}
            value={form.photoRetentionHours}
            onChange={(v) => setForm((f) => ({ ...f, photoRetentionHours: v }))}
            min={1}
            max={168}
          />
          <NumberField
            label={t("settings.late_pickup_grace")}
            value={form.latePickupGraceMinutes}
            onChange={(v) => setForm((f) => ({ ...f, latePickupGraceMinutes: v }))}
            min={0}
            max={60}
          />
        </div>

        <div className="bg-card border border-card-border rounded-2xl p-4 space-y-4">
          <h3 className="text-xs font-bold text-primary uppercase tracking-wider">{t("settings.billing")}</h3>
          <Field
            label={t("settings.payment_reference")}
            value={form.paymentReference}
            onChange={(v) => setForm((f) => ({ ...f, paymentReference: v }))}
            placeholder={t("settings.payment_placeholder")}
          />
        </div>

        <button
          onClick={() => save.mutate()}
          disabled={save.isPending}
          className="w-full bg-primary text-primary-foreground rounded-2xl py-3 font-semibold text-sm disabled:opacity-50"
        >
          {save.isPending ? t("settings.saving") : t("settings.save")}
        </button>
      </div>
    </div>
  );
}

function Field({ label, value, onChange, placeholder }: {
  label: string; value: string; onChange: (v: string) => void; placeholder?: string;
}) {
  return (
    <div>
      <label className="text-xs text-muted-foreground mb-1 block">{label}</label>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full bg-muted border border-border rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
      />
    </div>
  );
}

function NumberField({ label, value, onChange, min, max }: {
  label: string; value: number; onChange: (v: number) => void; min: number; max: number;
}) {
  return (
    <div>
      <label className="text-xs text-muted-foreground mb-1 block">{label}</label>
      <input
        type="number"
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        min={min}
        max={max}
        className="w-full bg-muted border border-border rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
      />
    </div>
  );
}
