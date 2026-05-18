import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Smartphone, MessageSquare, Mail } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { useI18n } from "@/lib/i18n";
import type { LucideIcon } from "lucide-react";
import type { StudentProfile, Parent } from "@workspace/api-client-react";

const PARENT_ID = 1;
const STUDENT_ID = 1;

function ToggleRow({
  icon: Icon,
  label,
  desc,
  checked,
  onChange,
}: {
  icon: LucideIcon;
  label: string;
  desc: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className="flex items-center gap-3 py-3.5 border-b border-card-border last:border-0">
      <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${checked ? "bg-primary/10" : "bg-muted"}`}>
        <Icon className={`w-4.5 h-4.5 ${checked ? "text-primary" : "text-muted-foreground"}`} />
      </div>
      <div className="flex-1 min-w-0">
        <div className="text-sm font-semibold text-foreground">{label}</div>
        <div className="text-xs text-muted-foreground mt-0.5">{desc}</div>
      </div>
      <button
        onClick={() => onChange(!checked)}
        role="switch"
        aria-checked={checked}
        className={`relative w-11 h-6 rounded-full transition-colors duration-200 shrink-0 ${checked ? "bg-primary" : "bg-muted-foreground/30"}`}
      >
        <span
          className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow-sm transition-transform duration-200 ${checked ? "translate-x-5" : "translate-x-0"}`}
        />
      </button>
    </div>
  );
}

export default function ParentSettings() {
  const { t } = useI18n();
  const queryClient = useQueryClient();

  const { data: student } = useQuery({
    queryKey: ["/api/students", STUDENT_ID],
    queryFn: async () => {
      const res = await fetch(`/api/students/${STUDENT_ID}`);
      return res.json() as Promise<StudentProfile>;
    },
  });

  const me = student?.parents?.find((p: Parent) => p.id === PARENT_ID) ?? student?.parents?.[0];

  const [notifPush, setNotifPush] = useState<boolean | null>(null);
  const [notifSms, setNotifSms] = useState<boolean | null>(null);
  const [notifEmail, setNotifEmail] = useState<boolean | null>(null);

  const push  = notifPush  !== null ? notifPush  : (me?.notificationPush  ?? true);
  const sms   = notifSms   !== null ? notifSms   : (me?.notificationSms   ?? true);
  const email = notifEmail !== null ? notifEmail : (me?.notificationEmail ?? true);

  async function patchNotif(field: string, value: boolean) {
    try {
      const res = await fetch(`/api/parents/${PARENT_ID}/notifications`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ [field]: value }),
      });
      if (!res.ok) throw new Error();
      await queryClient.invalidateQueries({ queryKey: ["/api/students", STUDENT_ID] });
      toast({ title: t("profile.notif_saved") });
    } catch {
      toast({ title: t("profile.notif_failed"), variant: "destructive" });
    }
  }

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="px-4 md:px-6 py-4 md:py-6 max-w-4xl space-y-6">

        <div className="space-y-3">
          <h2 className="text-xs font-bold text-primary uppercase tracking-wider">
            {t("profile.my_notifications")}
          </h2>
          <div className="bg-card border border-card-border rounded-2xl p-4 shadow-xs">
            <ToggleRow
              icon={Smartphone}
              label={t("profile.notif_push")}
              desc={t("profile.notif_push_desc")}
              checked={push}
              onChange={(v) => { setNotifPush(v); patchNotif("notificationPush", v); }}
            />
            <ToggleRow
              icon={MessageSquare}
              label={t("profile.notif_sms")}
              desc={t("profile.notif_sms_desc")}
              checked={sms}
              onChange={(v) => { setNotifSms(v); patchNotif("notificationSms", v); }}
            />
            <ToggleRow
              icon={Mail}
              label={t("profile.notif_email")}
              desc={t("profile.notif_email_desc")}
              checked={email}
              onChange={(v) => { setNotifEmail(v); patchNotif("notificationEmail", v); }}
            />
          </div>
        </div>

      </div>
    </div>
  );
}
