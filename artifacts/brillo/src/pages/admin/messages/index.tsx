import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useI18n } from "@/lib/i18n";
import { useRole } from "@/lib/role";
import { BottomSheet } from "@/components/BottomSheet";
import { FAB } from "@/components/FAB";
import { PenSquare, Megaphone, Users, UserCog } from "lucide-react";
import type { Conversation } from "@workspace/api-client-react";
import { ADMIN_IDS, ADMIN_TYPE, type Tab } from "./constants";
import { FamiliesTab } from "./components/FamiliesTab";
import { StaffTab } from "./components/StaffTab";
import { AnnouncementsTab } from "./components/AnnouncementsTab";
import { ComposeAnnouncementSheet } from "./components/ComposeAnnouncementSheet";
import { AdminConversationView } from "./components/AdminConversationView";

const TABS: { key: Tab; labelKey: string; icon: React.ReactNode }[] = [
  { key: "families",      labelKey: "messages.tab_families",      icon: <Users className="w-4 h-4" /> },
  { key: "staff",         labelKey: "messages.tab_staff",         icon: <UserCog className="w-4 h-4" /> },
  { key: "announcements", labelKey: "messages.tab_announcements", icon: <Megaphone className="w-4 h-4" /> },
];

export default function AdminMessages() {
  const { t } = useI18n();
  const { role } = useRole();
  const adminId = ADMIN_IDS[role] ?? 5;
  const qc = useQueryClient();

  const [tab, setTab] = useState<Tab>("families");
  const [activeConv, setActiveConv] = useState<Conversation | null>(null);
  const [composingAnnouncement, setComposingAnnouncement] = useState(false);

  if (activeConv) {
    return (
      <AdminConversationView
        conversation={activeConv}
        senderId={adminId}
        senderType={ADMIN_TYPE}
        onBack={() => {
          setActiveConv(null);
          qc.invalidateQueries({ queryKey: ["/api/conversations", adminId, ADMIN_TYPE] });
        }}
      />
    );
  }

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="px-4 md:px-6 py-4 md:py-6 max-w-4xl">
        <h2 className="text-xs font-bold text-primary uppercase tracking-wider mb-4">
          {t("messages.title")}
        </h2>

        <div className="flex gap-1 bg-muted rounded-xl p-1 mb-5">
          {TABS.map(({ key, labelKey, icon }) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-xs font-semibold transition-colors ${
                tab === key
                  ? "bg-card text-primary shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {icon}
              {t(labelKey)}
            </button>
          ))}
        </div>

        {tab === "families"      && <FamiliesTab adminId={adminId} onOpenConversation={setActiveConv} />}
        {tab === "staff"         && <StaffTab adminId={adminId} selfId={adminId} onOpenConversation={setActiveConv} />}
        {tab === "announcements" && <AnnouncementsTab />}
      </div>

      {tab === "announcements" && (
        <>
          <BottomSheet
            open={composingAnnouncement}
            onOpenChange={setComposingAnnouncement}
            title={t("messages.announce_new")}
          >
            <ComposeAnnouncementSheet
              staffId={adminId}
              onDone={() => setComposingAnnouncement(false)}
            />
          </BottomSheet>
          <FAB
            onClick={() => setComposingAnnouncement(true)}
            icon={<PenSquare className="w-5 h-5" />}
            label={t("messages.compose_btn")}
          />
        </>
      )}
    </div>
  );
}
