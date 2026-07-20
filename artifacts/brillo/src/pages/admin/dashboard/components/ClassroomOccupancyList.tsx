import { useI18n } from "@/lib/i18n";
import type { DashboardStatsClassroomOccupancyItem } from "@workspace/api-client-react";

export function ClassroomOccupancyList({ rooms }: { rooms: DashboardStatsClassroomOccupancyItem[] }) {
  const { t } = useI18n();

  return (
    <section>
      <h2 className="text-xs font-bold text-primary uppercase tracking-wider mb-3">{t("dashboard.classroom_occupancy")}</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
        {rooms.map((room) => (
          <div key={room.classroomId} className="bg-card border border-card-border rounded-2xl px-4 py-3 shadow-xs">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-semibold text-foreground">{room.classroomName}</span>
              <span className="text-sm text-muted-foreground">{room.checkedIn}/{room.capacity}</span>
            </div>
            <div className="w-full bg-muted rounded-full h-1.5 overflow-hidden">
              <div
                className="h-full bg-secondary rounded-full transition-all"
                style={{ width: `${Math.min(100, (room.checkedIn / room.capacity) * 100)}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
