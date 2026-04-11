import { useRole } from "@/lib/role";
import { Link, useLocation } from "wouter";
import {
  Home, MessageCircle, CreditCard, FileText, Users, ClipboardList,
  BookOpen, Clock, BarChart2, Settings, Baby
} from "lucide-react";

type NavItem = { label: string; path: string; icon: React.ReactNode };

function navFor(role: string): NavItem[] {
  switch (role) {
    case "parent":
      return [
        { label: "Feed", path: "/", icon: <Home className="w-5 h-5" /> },
        { label: "Messages", path: "/messages", icon: <MessageCircle className="w-5 h-5" /> },
        { label: "Billing", path: "/billing", icon: <CreditCard className="w-5 h-5" /> },
        { label: "Documents", path: "/documents", icon: <FileText className="w-5 h-5" /> },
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

export function BottomNav() {
  const { role } = useRole();
  const [location] = useLocation();
  const items = navFor(role);

  return (
    <nav className="sticky bottom-0 bg-background border-t border-border px-2 pb-6 pt-2 flex items-center justify-around z-40">
      {items.map((item) => {
        const active = location === item.path || (item.path !== "/" && location.startsWith(item.path));
        return (
          <Link key={item.path} href={item.path}>
            <button className={`flex flex-col items-center gap-1 px-2 py-1 min-w-12 rounded-xl transition-colors ${active ? "text-primary" : "text-muted-foreground"}`}>
              {item.icon}
              <span className="text-[10px] font-medium leading-none">{item.label}</span>
            </button>
          </Link>
        );
      })}
    </nav>
  );
}
