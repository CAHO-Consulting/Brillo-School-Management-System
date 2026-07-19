import { fmtTimestampFull } from "@/lib/fmt";
import { useI18n } from "@/lib/i18n";
import type { InfantLog } from "@workspace/api-client-react";
import { logTypeConfig } from "../helpers";

export function InfantLogCard({ log }: { log: InfantLog }) {
  const { t } = useI18n();
  const { icon, colorClass } = logTypeConfig(log.logType);
  const label = t(`log.${log.logType}`);

  return (
    <div className={`border rounded-2xl p-3 ${colorClass}`}>
      <div className="text-lg mb-1">{icon}</div>
      <div className="text-xs font-bold text-foreground">{label}</div>
      {log.feedAmount && <div className="text-xs text-muted-foreground">{log.feedAmount}oz</div>}
      {log.mood && <div className="text-xs text-muted-foreground capitalize">{log.mood}</div>}
      {log.napDuration && <div className="text-xs text-muted-foreground">{log.napDuration} min</div>}
      <div className="text-xs text-muted-foreground mt-1">{fmtTimestampFull(log.loggedAt)}</div>
    </div>
  );
}
