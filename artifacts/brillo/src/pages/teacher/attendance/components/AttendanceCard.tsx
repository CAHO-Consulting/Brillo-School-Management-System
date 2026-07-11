import { useI18n } from "@/lib/i18n";
import { Avatar } from "@/components/Avatar";
import { StatusBadge } from "@/components/StatusBadge";
import { fmtTimestamp } from "@/lib/fmt";
import { CheckCircle, XCircle, UserCheck } from "lucide-react";
import type { AttendanceRecord } from "@workspace/api-client-react";

export function AttendanceCard({ record, colorIndex, onCheckIn, onCheckOut, isPending }: {
  record: AttendanceRecord;
  colorIndex: number;
  onCheckIn: () => void;
  onCheckOut: () => void;
  isPending: boolean;
}) {
  const { t } = useI18n();
  const status = record.checkOutTime ? "checked_out" : record.checkInTime ? "checked_in" : "absent";

  return (
    <div className="bg-card border border-card-border rounded-2xl p-4 shadow-xs">
      <div className="flex items-center gap-3">
        <Avatar firstName={record.firstName} lastName={record.lastName} colorIndex={colorIndex} />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-sm font-semibold text-foreground">{record.firstName} {record.lastName}</span>
            <StatusBadge status={status} />
          </div>
          <div className="text-xs text-muted-foreground mt-0.5">
            {record.checkInTime && (
              <span>{t("attendance.in", { time: fmtTimestamp(record.checkInTime) })}</span>
            )}
            {record.checkOutTime && (
              <span> · {t("attendance.out", { time: fmtTimestamp(record.checkOutTime) })}</span>
            )}
            {!record.checkInTime && <span>{t("attendance.not_yet_arrived")}</span>}
          </div>
        </div>
        <div className="flex flex-col gap-1 shrink-0">
          {!record.checkInTime && (
            <button
              onClick={onCheckIn}
              disabled={isPending}
              className="flex items-center gap-1 px-3 py-1.5 bg-secondary text-secondary-foreground rounded-full text-xs font-medium disabled:opacity-50"
            >
              <UserCheck className="w-3.5 h-3.5" />
              {t("attendance.btn_in")}
            </button>
          )}
          {record.checkInTime && !record.checkOutTime && (
            <button
              onClick={onCheckOut}
              disabled={isPending}
              className="flex items-center gap-1 px-3 py-1.5 bg-muted text-muted-foreground rounded-full text-xs font-medium disabled:opacity-50"
            >
              <XCircle className="w-3.5 h-3.5" />
              {t("attendance.btn_out")}
            </button>
          )}
          {record.checkOutTime && <CheckCircle className="w-5 h-5 text-muted-foreground" />}
        </div>
      </div>
    </div>
  );
}
