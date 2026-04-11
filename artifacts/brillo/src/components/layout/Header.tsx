import { useRole, ROLES, type Role } from "@/lib/role";
import { useI18n, type Lang } from "@/lib/i18n";
import { ChevronDown, Globe } from "lucide-react";
import { useState } from "react";
import { useLocation } from "wouter";
import { useIsDesktop } from "@/hooks/useMediaQuery";

export function Header() {
  const { role, setRole } = useRole();
  const { lang, setLang, t } = useI18n();
  const [open, setOpen] = useState(false);
  const [location, navigate] = useLocation();
  const isDesktop = useIsDesktop();

  const pageTitle = getPageTitle(role, location, t);

  return (
    <header
      className={`sticky top-0 z-50 bg-card border-b border-border flex items-center justify-between ${
        isDesktop ? "px-6 py-3" : "px-4 pt-12 pb-3"
      }`}
    >
      {isDesktop ? (
        <div>
          <h1 className="text-lg font-semibold text-foreground">{pageTitle}</h1>
        </div>
      ) : (
        <div>
          <span
            className="text-xl font-semibold text-primary"
            style={{ fontFamily: "Fraunces, serif", letterSpacing: "-0.02em" }}
          >
            brillo
          </span>
          <div className="text-xs text-muted-foreground mt-0.5">Sunrise Montessori, Austin TX</div>
        </div>
      )}

      <div className="flex items-center gap-2">
        <button
          onClick={() => setLang(lang === "en" ? "es" : "en")}
          className="flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-muted hover:bg-accent transition-colors text-xs font-semibold text-muted-foreground"
          title={lang === "en" ? "Cambiar a Español" : "Switch to English"}
        >
          <Globe className="w-3 h-3" />
          {lang === "en" ? "ES" : "EN"}
        </button>

        <div className="relative">
          <button
            onClick={() => setOpen((v) => !v)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-accent hover:bg-accent/80 transition-colors text-sm font-medium text-accent-foreground"
          >
            {t(`role.${role}`)}
            <ChevronDown className="w-3.5 h-3.5" />
          </button>

          {open && (
            <div className="absolute right-0 top-full mt-2 bg-card border border-border rounded-2xl shadow-lg overflow-hidden z-50 min-w-48">
              {(Object.entries(ROLES) as [Role, typeof ROLES[Role]][]).map(([key, val]) => (
                <button
                  key={key}
                  onClick={() => { setRole(key); setOpen(false); navigate("/"); }}
                  className={`w-full text-left px-4 py-3 text-sm hover:bg-accent transition-colors ${role === key ? "font-semibold text-primary" : "text-foreground"}`}
                >
                  <div className="font-medium">{t(`role.${key}`)}</div>
                  <div className="text-xs text-muted-foreground mt-0.5">{val.personaName}</div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {open && (
        <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
      )}
    </header>
  );
}

function getPageTitle(role: string, location: string, t: (k: string) => string): string {
  const path = location || "/";

  const titles: Record<string, Record<string, string>> = {
    parent: {
      "/": t("page.home"),
      "/activity": t("page.activity"),
      "/billing": t("page.billing"),
      "/profile": t("page.profile"),
    },
    teacher: {
      "/": t("page.attendance"),
      "/attendance": t("page.attendance"),
      "/infant-logs": t("page.infant_logs"),
      "/activity": t("page.activity"),
      "/clock": t("page.clock"),
    },
    elevated_teacher: {
      "/": t("page.attendance"),
      "/attendance": t("page.attendance"),
      "/infant-logs": t("page.infant_logs"),
      "/activity": t("page.activity"),
      "/messages": t("page.messages"),
      "/clock": t("page.clock"),
    },
    admin: {
      "/": t("page.dashboard"),
      "/students": t("page.students"),
      "/staff": t("page.staff"),
      "/billing": t("page.billing"),
      "/documents": t("page.documents"),
    },
    super_admin: {
      "/": t("page.dashboard"),
      "/students": t("page.students"),
      "/staff": t("page.staff"),
      "/billing": t("page.billing"),
      "/settings": t("page.settings"),
    },
  };

  return titles[role]?.[path] ?? "Brillo";
}
