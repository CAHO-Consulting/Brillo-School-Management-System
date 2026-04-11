import { useRole } from "@/lib/role";
import { useI18n } from "@/lib/i18n";
import { Link, useLocation } from "wouter";
import {
  Home, Activity, CreditCard, User, Users, ClipboardList,
  BookOpen, Clock, BarChart2, Settings, Baby, MessageCircle, FileText
} from "lucide-react";

type NavItem = { key: string; path: string; icon: React.ReactNode };

function navFor(role: string): NavItem[] {
  switch (role) {
    case "parent":
      return [
        { key: "nav.home",       path: "/",          icon: <Home className="w-5 h-5" /> },
        { key: "nav.activity",   path: "/activity",  icon: <Activity className="w-5 h-5" /> },
        { key: "nav.billing",    path: "/billing",   icon: <CreditCard className="w-5 h-5" /> },
        { key: "nav.profile",    path: "/profile",   icon: <User className="w-5 h-5" /> },
        { key: "nav.settings",   path: "/settings",  icon: <Settings className="w-5 h-5" /> },
      ];
    case "teacher":
      return [
        { key: "nav.attendance",   path: "/attendance",  icon: <ClipboardList className="w-5 h-5" /> },
        { key: "nav.infant_logs",  path: "/infant-logs", icon: <Baby className="w-5 h-5" /> },
        { key: "nav.activity",     path: "/activity",    icon: <BookOpen className="w-5 h-5" /> },
        { key: "nav.clock",        path: "/clock",       icon: <Clock className="w-5 h-5" /> },
      ];
    case "elevated_teacher":
      return [
        { key: "nav.attendance",   path: "/attendance",  icon: <ClipboardList className="w-5 h-5" /> },
        { key: "nav.infant_logs",  path: "/infant-logs", icon: <Baby className="w-5 h-5" /> },
        { key: "nav.activity",     path: "/activity",    icon: <BookOpen className="w-5 h-5" /> },
        { key: "nav.messages",     path: "/messages",    icon: <MessageCircle className="w-5 h-5" /> },
        { key: "nav.clock",        path: "/clock",       icon: <Clock className="w-5 h-5" /> },
      ];
    case "admin":
      return [
        { key: "nav.dashboard", path: "/",          icon: <BarChart2 className="w-5 h-5" /> },
        { key: "nav.students",  path: "/students",   icon: <Users className="w-5 h-5" /> },
        { key: "nav.staff",     path: "/staff",      icon: <ClipboardList className="w-5 h-5" /> },
        { key: "nav.billing",   path: "/billing",    icon: <CreditCard className="w-5 h-5" /> },
        { key: "nav.docs",      path: "/documents",  icon: <FileText className="w-5 h-5" /> },
      ];
    case "super_admin":
      return [
        { key: "nav.dashboard", path: "/",          icon: <BarChart2 className="w-5 h-5" /> },
        { key: "nav.students",  path: "/students",   icon: <Users className="w-5 h-5" /> },
        { key: "nav.staff",     path: "/staff",      icon: <ClipboardList className="w-5 h-5" /> },
        { key: "nav.billing",   path: "/billing",    icon: <CreditCard className="w-5 h-5" /> },
        { key: "nav.settings",  path: "/settings",   icon: <Settings className="w-5 h-5" /> },
      ];
    default:
      return [];
  }
}

export function BottomNav() {
  const { role } = useRole();
  const { t } = useI18n();
  const [location] = useLocation();
  const items = navFor(role);

  return (
    <nav className="sticky bottom-0 bg-card border-t border-border px-2 pb-6 pt-2 flex items-center justify-around z-40">
      {items.map((item) => {
        const active = location === item.path || (item.path !== "/" && location.startsWith(item.path));
        return (
          <Link key={item.path} href={item.path}>
            <button className={`flex flex-col items-center gap-1 px-2 py-1 min-w-12 rounded-xl transition-colors ${active ? "text-primary" : "text-muted-foreground"}`}>
              {item.icon}
              <span className="text-[10px] font-medium leading-none">{t(item.key)}</span>
            </button>
          </Link>
        );
      })}
    </nav>
  );
}
