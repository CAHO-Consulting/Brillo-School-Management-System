import { ShieldCheck } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import type { Conversation } from "@workspace/api-client-react";

export function ConversationHeader({ conversation, senderId, onBack }: {
  conversation: Conversation;
  senderId: number;
  onBack: () => void;
}) {
  const { t } = useI18n();
  const isAdmin = conversation.staffGroup === "admin";
  const staffParticipants = conversation.participants.filter((p) => p.type === "staff");
  const otherParents = conversation.participants.filter((p) => p.type === "parent" && p.id !== senderId);

  const title = isAdmin
    ? t("messages.administration")
    : (staffParticipants[0]?.name ?? t("messages.role_lead_teacher"));

  const subtitle = [
    t("messages.re_student", { name: conversation.studentName! }),
    ...otherParents.map((p) => p.name.split(" ")[0]),
  ].join(" · ");

  return (
    <div className="flex items-center gap-3 px-4 py-3 border-b border-border shrink-0">
      <button onClick={onBack} className="text-primary text-sm font-medium">{t("common.back")}</button>
      <div className="flex-1 text-center min-w-0">
        <div className="flex items-center justify-center gap-1.5">
          {isAdmin && <ShieldCheck className="w-3.5 h-3.5 text-amber-600 shrink-0" />}
          <span className="font-semibold text-sm text-foreground truncate">{title}</span>
        </div>
        <div className="flex items-center justify-center gap-1 mt-0.5">
          <span className={`text-[11px] font-medium ${isAdmin ? "text-amber-600" : "text-secondary"}`}>
            {subtitle}
          </span>
        </div>
      </div>
      <div className="w-10 shrink-0" />
    </div>
  );
}
