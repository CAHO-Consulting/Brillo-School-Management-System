import { useRole, ROLES, type Role } from "@/lib/role";
import { ChevronDown } from "lucide-react";
import { useState } from "react";
import { useLocation } from "wouter";

export function Header() {
  const { role, setRole, info } = useRole();
  const [open, setOpen] = useState(false);
  const [, navigate] = useLocation();

  return (
    <header className="sticky top-0 z-50 bg-card border-b border-border px-4 pt-12 pb-3 flex items-center justify-between">
      <div>
        <span
          className="text-xl font-semibold text-primary"
          style={{ fontFamily: "Fraunces, serif", letterSpacing: "-0.02em" }}
        >
          brillo
        </span>
        <div className="text-xs text-muted-foreground mt-0.5">Sunrise Montessori, Austin TX</div>
      </div>

      <div className="relative">
        <button
          onClick={() => setOpen((v) => !v)}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-accent hover:bg-accent/80 transition-colors text-sm font-medium text-accent-foreground"
        >
          {ROLES[role].label}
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
                <div className="font-medium">{val.label}</div>
                <div className="text-xs text-muted-foreground mt-0.5">{val.personaName}</div>
              </button>
            ))}
          </div>
        )}
      </div>

      {open && (
        <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
      )}
    </header>
  );
}
