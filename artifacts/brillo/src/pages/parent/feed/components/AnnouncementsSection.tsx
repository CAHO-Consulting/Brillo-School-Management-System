import { fmtTimestampFull } from "@/lib/fmt";
import { useI18n } from "@/lib/i18n";
import type { Announcement } from "@workspace/api-client-react";

export function AnnouncementsSection({ announcements }: { announcements: Announcement[] }) {
  const { t } = useI18n();
  return (
    <section>
      <h2 className="text-xs font-bold text-primary uppercase tracking-wider mb-2">{t("home.announcements")}</h2>
      <div className="space-y-2">
        {announcements.map((ann) => (
          <div key={ann.id} className="bg-primary/15 border border-primary/30 rounded-2xl p-4">
            <div className="flex items-start gap-2">
              <div className="mt-1.5 w-2 h-2 rounded-full bg-primary shrink-0" />
              <div>
                <p className="text-sm text-foreground leading-relaxed">{ann.content}</p>
                <p className="text-xs text-muted-foreground mt-1.5">
                  {ann.staffName && <span className="font-medium text-foreground/70">{ann.staffName}</span>}
                  {ann.staffName && " · "}
                  {fmtTimestampFull(ann.sentAt)}
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
