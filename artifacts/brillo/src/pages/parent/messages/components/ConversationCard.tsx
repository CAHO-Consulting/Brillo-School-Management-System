import { Users, ShieldCheck } from "lucide-react";
import { fmtTimestamp } from "@/lib/fmt";
import { Avatar } from "@/components/Avatar";
import { useI18n } from "@/lib/i18n";
import type { Conversation } from "@workspace/api-client-react";
import { PARENT_ID } from "../constants";
import { STAFF_GROUP_BADGE } from "../helpers";

export function ConversationCard({ conv, colorIndex, onClick }: {
  conv: Conversation;
  colorIndex: number;
  onClick: () => void;
}) {
  const { t } = useI18n();
  const isAdmin = conv.staffGroup === "admin";
  const badge = STAFF_GROUP_BADGE[isAdmin ? "admin" : "teacher"];
  const staffParticipants = conv.participants.filter((p) => p.type === "staff");
  const otherParents = conv.participants.filter((p) => p.type === "parent" && p.id !== PARENT_ID);
  const title = isAdmin ? t("messages.administration") : (staffParticipants[0]?.name ?? t("messages.role_lead_teacher"));

  return (
    <button
      onClick={onClick}
      className="w-full bg-card border border-card-border rounded-2xl p-4 shadow-xs text-left hover:bg-accent transition-colors mb-2"
    >
      <div className="flex items-center gap-3">
        {isAdmin ? (
          <div className="w-10 h-10 rounded-full bg-amber-100 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5 text-amber-700" />
          </div>
        ) : (
          <Avatar
            firstName={staffParticipants[0]?.name.split(" ")[0] ?? "?"}
            lastName={staffParticipants[0]?.name.split(" ")[1] ?? "?"}
            colorIndex={colorIndex}
          />
        )}
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="font-semibold text-sm text-foreground truncate">{title}</span>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${badge.badgeClass}`}>
                {t(badge.labelKey)}
              </span>
            </div>
            <span className="text-xs text-muted-foreground shrink-0">{fmtTimestamp(conv.lastMessageAt)}</span>
          </div>

          <div className="flex items-center gap-1 mt-0.5">
            <span className="text-[11px] text-muted-foreground">{t("messages.re_student", { name: conv.studentName! })}</span>
            {otherParents.length > 0 && (
              <>
                <span className="text-[11px] text-muted-foreground">·</span>
                <Users className="w-2.5 h-2.5 text-muted-foreground" />
                <span className="text-[11px] text-muted-foreground truncate">
                  {otherParents.map((p) => p.name.split(" ")[0]).join(", ")}
                </span>
              </>
            )}
          </div>

          <p className="text-sm text-muted-foreground truncate mt-1">
            {conv.lastMessage ?? t("messages.start_conversation")}
            {isAdmin && staffParticipants.length > 0 && (
              <span className="text-[10px] text-muted-foreground ml-1">
                · {staffParticipants.map((s) => s.name.split(" ")[0]).join(", ")}
              </span>
            )}
          </p>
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
