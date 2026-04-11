import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "@/hooks/use-toast";
import { Settings } from "lucide-react";

export default function SuperAdminSettings() {
  const qc = useQueryClient();

  const { data: settings, isLoading } = useQuery({
    queryKey: ["/api/school/settings"],
    queryFn: async () => {
      const res = await fetch("/api/school/settings");
      return res.json() as Promise<any>;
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
      toast({ title: "Settings saved" });
    },
    onError: () => toast({ title: "Failed to save settings", variant: "destructive" }),
  });

  if (isLoading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="text-muted-foreground text-sm">Loading...</div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="px-4 py-4 space-y-4">
        <div className="flex items-center gap-2 mb-2">
          <Settings className="w-4 h-4 text-primary" />
          <h2 className="text-sm font-semibold text-foreground">School Settings</h2>
        </div>

        <div className="bg-card border border-card-border rounded-2xl p-4 space-y-4">
          <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">General</h3>

          <Field
            label="School Name"
            value={form.name}
            onChange={(v) => setForm((f) => ({ ...f, name: v }))}
          />
          <Field
            label="Address"
            value={form.address}
            onChange={(v) => setForm((f) => ({ ...f, address: v }))}
          />
          <div>
            <label className="text-xs text-muted-foreground mb-1 block">Timezone</label>
            <select
              value={form.timezone}
              onChange={(e) => setForm((f) => ({ ...f, timezone: e.target.value }))}
              className="w-full bg-muted border border-border rounded-xl px-3 py-2 text-sm"
            >
              <option value="America/Chicago">Central Time (Chicago)</option>
              <option value="America/New_York">Eastern Time (New York)</option>
              <option value="America/Denver">Mountain Time (Denver)</option>
              <option value="America/Los_Angeles">Pacific Time (Los Angeles)</option>
            </select>
          </div>
        </div>

        <div className="bg-card border border-card-border rounded-2xl p-4 space-y-4">
          <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Policies</h3>

          <NumberField
            label="Photo Retention (hours)"
            value={form.photoRetentionHours}
            onChange={(v) => setForm((f) => ({ ...f, photoRetentionHours: v }))}
            min={1}
            max={168}
          />
          <NumberField
            label="Late Pickup Grace (minutes)"
            value={form.latePickupGraceMinutes}
            onChange={(v) => setForm((f) => ({ ...f, latePickupGraceMinutes: v }))}
            min={0}
            max={60}
          />
        </div>

        <div className="bg-card border border-card-border rounded-2xl p-4 space-y-4">
          <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Billing</h3>
          <Field
            label="Payment Reference"
            value={form.paymentReference}
            onChange={(v) => setForm((f) => ({ ...f, paymentReference: v }))}
            placeholder="e.g. Zelle: billing@school.com"
          />
        </div>

        <button
          onClick={() => save.mutate()}
          disabled={save.isPending}
          className="w-full bg-primary text-primary-foreground rounded-2xl py-3 font-semibold text-sm disabled:opacity-50"
        >
          {save.isPending ? "Saving..." : "Save Settings"}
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
