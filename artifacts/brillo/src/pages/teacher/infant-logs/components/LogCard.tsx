import { useI18n } from "@/lib/i18n";
import { Avatar } from "@/components/Avatar";
import { fmtTimestampFull } from "@/lib/fmt";
import type { InfantLog } from "@workspace/api-client-react";
import { LOG_ICONS } from "../constants";

export function LogCard({ log, colorIndex }: { log: InfantLog; colorIndex: number }) {
  const { t } = useI18n();
  const icon      = LOG_ICONS[log.logType] ?? "📋";
  const nameParts = (log.studentName as string)?.split(" ") ?? ["?", "?"];

  return (
    <div className="bg-card border border-card-border rounded-2xl p-4 shadow-xs">
      <div className="flex items-start gap-3">
        <Avatar firstName={nameParts[0]} lastName={nameParts[1] ?? "?"} size="sm" colorIndex={colorIndex} />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-sm font-bold text-foreground">{log.studentName}</span>
            <span className="text-base">{icon}</span>
            <span className="text-xs font-medium text-muted-foreground">{t(`log.${log.logType}`) || log.logType}</span>
          </div>
          <div className="text-xs text-muted-foreground mt-1">
            {log.feedAmount && <span>{log.feedAmount}oz {log.feedType} · </span>}
            {log.diaperType && <span className="capitalize">{log.diaperType} · </span>}
            {log.napDuration && <span>{t("logs.nap_min", { min: log.napDuration })} · </span>}
            {fmtTimestampFull(log.loggedAt)}
          </div>
          {log.notes && <p className="text-xs text-foreground/70 mt-1 italic">{log.notes}</p>}
        </div>
      </div>
    </div>
  );
}
