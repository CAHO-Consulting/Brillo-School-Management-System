import { useI18n } from "@/lib/i18n";
import { fmtTimestamp } from "@/lib/fmt";
import { ShieldCheck } from "lucide-react";
import type { Conversation } from "@workspace/api-client-react";

export function ColleagueAdminCard({ conv, onClick }: {
  conv: Conversation;
  onClick: () => void;
}) {
  const { t } = useI18n();

  return (
    <button
      onClick={onClick}
      className="w-full bg-card border border-card-border rounded-2xl p-4 shadow-xs text-left hover:bg-accent transition-colors"
    >
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-full bg-amber-100 flex items-center justify-center shrink-0">
          <ShieldCheck className="w-5 h-5 text-amber-700" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <span className="font-semibold text-sm text-foreground">{t("messages.administration")}</span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 shrink-0">{t("messages.role_admin")}</span>
            </div>
            <span className="text-xs text-muted-foreground shrink-0">{fmtTimestamp(conv.lastMessageAt)}</span>
          </div>
          <p className="text-sm text-muted-foreground truncate mt-1">{conv.lastMessage ?? t("messages.start_conversation")}</p>
        </div>
        {conv.unreadCount > 0 && (
          <span className="bg-primary text-primary-foreground text-xs w-5 h-5 rounded-full flex items-center justify-center font-semibold shrink-0">
            {conv.unreadCount > 9 ? "9+" : conv.unreadCount}
          </span>
        )}
      </div>
    </button>
  );
}
