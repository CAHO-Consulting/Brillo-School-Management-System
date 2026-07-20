import { useRole } from "@/lib/role";
import { useI18n } from "@/lib/i18n";
import { Link, useLocation } from "wouter";
import {
  Home, Activity, CreditCard, User, Users, ClipboardList,
  BarChart2, Settings, Baby, MessageCircle, FileText, DoorOpen
} from "lucide-react";
import { useUnreadMessages } from "@/hooks/useUnreadMessages";

type NavItem = { key: string; path: string; icon: React.ReactNode };

function navFor(role: string): NavItem[] {
  switch (role) {
    case "parent":
      return [
        { key: "nav.home",       path: "/",          icon: <Home className="w-5 h-5" /> },
        { key: "nav.activity",   path: "/activity",  icon: <Activity className="w-5 h-5" /> },
        { key: "nav.messages",   path: "/messages",  icon: <MessageCircle className="w-5 h-5" /> },
        { key: "nav.billing",    path: "/billing",   icon: <CreditCard className="w-5 h-5" /> },
        { key: "nav.docs",       path: "/documents", icon: <FileText className="w-5 h-5" /> },
        { key: "nav.profile",    path: "/profile",   icon: <User className="w-5 h-5" /> },
        { key: "nav.settings",   path: "/settings",  icon: <Settings className="w-5 h-5" /> },
      ];
    case "teacher":
      return [
        { key: "nav.my_room",  path: "/attendance",  icon: <DoorOpen className="w-5 h-5" /> },
        { key: "nav.log",      path: "/infant-logs", icon: <Baby className="w-5 h-5" /> },
        { key: "nav.messages", path: "/messages",    icon: <MessageCircle className="w-5 h-5" /> },
        { key: "nav.profile",  path: "/activity",    icon: <User className="w-5 h-5" /> },
      ];
    case "elevated_teacher":
      return [
        { key: "nav.my_room",  path: "/attendance",  icon: <DoorOpen className="w-5 h-5" /> },
        { key: "nav.log",      path: "/infant-logs", icon: <Baby className="w-5 h-5" /> },
        { key: "nav.messages", path: "/messages",    icon: <MessageCircle className="w-5 h-5" /> },
        { key: "nav.profile",  path: "/activity",    icon: <User className="w-5 h-5" /> },
      ];
    case "admin":
      return [
        { key: "nav.dashboard", path: "/",          icon: <BarChart2 className="w-5 h-5" /> },
        { key: "nav.students",  path: "/students",   icon: <Users className="w-5 h-5" /> },
        { key: "nav.staff",     path: "/staff",      icon: <ClipboardList className="w-5 h-5" /> },
        { key: "nav.billing",   path: "/billing",    icon: <CreditCard className="w-5 h-5" /> },
        { key: "nav.docs",      path: "/documents",  icon: <FileText className="w-5 h-5" /> },
        { key: "nav.messages",  path: "/messages",   icon: <MessageCircle className="w-5 h-5" /> },
      ];
    case "super_admin":
      return [
        { key: "nav.dashboard", path: "/",          icon: <BarChart2 className="w-5 h-5" /> },
        { key: "nav.students",  path: "/students",   icon: <Users className="w-5 h-5" /> },
        { key: "nav.staff",     path: "/staff",      icon: <ClipboardList className="w-5 h-5" /> },
        { key: "nav.billing",   path: "/billing",    icon: <CreditCard className="w-5 h-5" /> },
        { key: "nav.docs",      path: "/documents",  icon: <FileText className="w-5 h-5" /> },
        { key: "nav.settings",  path: "/settings",   icon: <Settings className="w-5 h-5" /> },
        { key: "nav.messages",  path: "/messages",   icon: <MessageCircle className="w-5 h-5" /> },
      ];
    default:
      return [];
  }
}

export function Sidebar() {
  const { role, info } = useRole();
  const { t } = useI18n();
  const [location] = useLocation();
  const items = navFor(role);
  const unread = useUnreadMessages();

  return (
    <aside className="w-60 shrink-0 bg-sidebar border-r border-sidebar-border flex flex-col h-screen sticky top-0">
      <div className="px-5 pt-6 pb-4">
        <span
          className="text-2xl font-semibold text-primary"
          style={{ fontFamily: "Fraunces, serif", letterSpacing: "-0.02em" }}
        >
          brillo
        </span>
        <div className="text-xs text-muted-foreground mt-1">Sunrise Montessori, Austin TX</div>
      </div>

      <nav className="flex-1 px-3 py-2 space-y-1">
        {items.map((item) => {
          const active = location === item.path || (item.path !== "/" && location.startsWith(item.path));
          const showBadge = item.path === "/messages" && unread > 0;
          return (
            <Link key={item.path} href={item.path}>
              <button
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  active
                    ? "bg-sidebar-accent text-primary"
                    : "text-sidebar-foreground hover:bg-sidebar-accent/50"
                }`}
              >
                <div className="relative shrink-0">
                  {item.icon}
                  {showBadge && (
                    <span className="absolute -top-1.5 -right-1.5 min-w-[16px] h-4 bg-primary text-primary-foreground text-[9px] font-bold rounded-full flex items-center justify-center px-0.5 leading-none">
                      {unread > 9 ? "9+" : unread}
                    </span>
                  )}
                </div>
                <span className="flex-1 text-left">{t(item.key)}</span>
                {showBadge && (
                  <span className="ml-auto bg-primary text-primary-foreground text-[10px] font-bold rounded-full min-w-[18px] h-[18px] flex items-center justify-center px-1 leading-none">
                    {unread > 9 ? "9+" : unread}
                  </span>
                )}
              </button>
            </Link>
          );
        })}
      </nav>

      <div className="px-4 py-4 border-t border-sidebar-border">
        <div className="text-sm font-medium text-sidebar-foreground">{info.personaName}</div>
        <div className="text-xs text-muted-foreground">{info.personaTitle}</div>
      </div>
    </aside>
  );
}
