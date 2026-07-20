import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Smartphone, MessageSquare, Mail } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { useI18n } from "@/lib/i18n";
import type { Parent } from "@workspace/api-client-react";
import { PARENT_ID } from "./constants";
import { ToggleRow } from "./components/ToggleRow";

const PARENTS_KEY = ["/api/parents"];

export default function ParentSettings() {
  const { t } = useI18n();
  const queryClient = useQueryClient();

  const { data: parents } = useQuery({
    queryKey: PARENTS_KEY,
    queryFn: async () => {
      const res = await fetch(`/api/parents`);
      return res.json() as Promise<Parent[]>;
    },
  });

  const me = parents?.find((p) => p.id === PARENT_ID);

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
      await queryClient.invalidateQueries({ queryKey: PARENTS_KEY });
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
