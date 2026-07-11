import { useI18n } from "@/lib/i18n";
import { LogIn, LogOut } from "lucide-react";
import { msToHours } from "../../helpers";

export function ClockFab({ isClockedIn, elapsedMs, isPending, onToggle }: {
  isClockedIn: boolean;
  elapsedMs: number;
  isPending: boolean;
  onToggle: () => void;
}) {
  const { t } = useI18n();

  return (
    <>
      {isClockedIn && (
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-secondary animate-pulse shrink-0" />
          <span className="text-xs font-semibold text-secondary">
            {t("my_room.your_shift")} · {msToHours(elapsedMs)}
          </span>
        </div>
      )}
      <button
        onClick={onToggle}
        disabled={isPending}
        className={`fixed bottom-24 right-5 z-30 flex items-center gap-2 rounded-full shadow-lg active:scale-95 transition-transform disabled:opacity-50 ${
          isClockedIn
            ? "bg-foreground text-background px-5 py-3"
            : "bg-secondary text-secondary-foreground px-5 py-3"
        }`}
      >
        {isClockedIn ? <LogOut className="w-5 h-5" /> : <LogIn className="w-5 h-5" />}
        <span className="text-sm font-semibold">
          {isClockedIn ? t("clock.btn_clock_out") : t("clock.btn_clock_in")}
        </span>
      </button>
    </>
  );
}
