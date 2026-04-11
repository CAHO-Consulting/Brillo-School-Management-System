import { useRole } from "@/lib/role";
import { Link, useLocation } from "wouter";
import {
  Home, Activity, CreditCard, User, Users, ClipboardList,
  BookOpen, Clock, BarChart2, Settings, Baby, MessageCircle, FileText
} from "lucide-react";

type NavItem = { label: string; path: string; icon: React.ReactNode };

function navFor(role: string): NavItem[] {
  switch (role) {
    case "parent":
      return [
        { label: "Home", path: "/", icon: <Home className="w-5 h-5" /> },
        { label: "Activity", path: "/activity", icon: <Activity className="w-5 h-5" /> },
        { label: "Billing", path: "/billing", icon: <CreditCard className="w-5 h-5" /> },
        { label: "Profile", path: "/profile", icon: <User className="w-5 h-5" /> },
      ];
    case "teacher":
      return [
        { label: "Attendance", path: "/attendance", icon: <ClipboardList className="w-5 h-5" /> },
        { label: "Infant Logs", path: "/infant-logs", icon: <Baby className="w-5 h-5" /> },
        { label: "Activity", path: "/activity", icon: <BookOpen className="w-5 h-5" /> },
        { label: "Clock", path: "/clock", icon: <Clock className="w-5 h-5" /> },
      ];
    case "elevated_teacher":
      return [
        { label: "Attendance", path: "/attendance", icon: <ClipboardList className="w-5 h-5" /> },
        { label: "Infant Logs", path: "/infant-logs", icon: <Baby className="w-5 h-5" /> },
        { label: "Activity", path: "/activity", icon: <BookOpen className="w-5 h-5" /> },
        { label: "Messages", path: "/messages", icon: <MessageCircle className="w-5 h-5" /> },
        { label: "Clock", path: "/clock", icon: <Clock className="w-5 h-5" /> },
      ];
    case "admin":
      return [
        { label: "Dashboard", path: "/", icon: <BarChart2 className="w-5 h-5" /> },
        { label: "Students", path: "/students", icon: <Users className="w-5 h-5" /> },
        { label: "Staff", path: "/staff", icon: <ClipboardList className="w-5 h-5" /> },
        { label: "Billing", path: "/billing", icon: <CreditCard className="w-5 h-5" /> },
        { label: "Docs", path: "/documents", icon: <FileText className="w-5 h-5" /> },
      ];
    case "super_admin":
      return [
        { label: "Dashboard", path: "/", icon: <BarChart2 className="w-5 h-5" /> },
        { label: "Students", path: "/students", icon: <Users className="w-5 h-5" /> },
        { label: "Staff", path: "/staff", icon: <ClipboardList className="w-5 h-5" /> },
        { label: "Billing", path: "/billing", icon: <CreditCard className="w-5 h-5" /> },
        { label: "Settings", path: "/settings", icon: <Settings className="w-5 h-5" /> },
      ];
    default:
      return [];
  }
}

export function Sidebar() {
  const { role, info } = useRole();
  const [location] = useLocation();
  const items = navFor(role);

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
          return (
            <Link key={item.path} href={item.path}>
              <button
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  active
                    ? "bg-sidebar-accent text-primary"
                    : "text-sidebar-foreground hover:bg-sidebar-accent/50"
                }`}
              >
                {item.icon}
                {item.label}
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
