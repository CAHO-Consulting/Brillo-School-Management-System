import { ShieldCheck, GraduationCap } from "lucide-react";

export function InitiateColleagueCard({ label, sublabel, hint, icon, isPending, onClick }: {
  label: string;
  sublabel: string;
  hint: string;
  icon: "teacher" | "admin";
  isPending: boolean;
  onClick: () => void;
}) {
  const isAdmin = icon === "admin";

  return (
    <button
      onClick={onClick}
      disabled={isPending}
      className={`w-full bg-card border border-dashed rounded-2xl p-4 shadow-xs text-left transition-colors disabled:opacity-60 ${
        isAdmin ? "border-amber-300 hover:bg-amber-50/50" : "border-secondary/40 hover:bg-secondary/5"
      }`}
    >
      <div className="flex items-center gap-3">
        <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
          isAdmin ? "bg-amber-50 border border-amber-200" : "bg-secondary/10 border border-secondary/20"
        }`}>
          {isAdmin
            ? <ShieldCheck className="w-5 h-5 text-amber-400" />
            : <GraduationCap className="w-5 h-5 text-secondary/60" />}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="font-semibold text-sm text-foreground">{label}</span>
            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
              isAdmin ? "bg-amber-100 text-amber-700" : "bg-secondary/15 text-secondary"
            }`}>
              {sublabel}
            </span>
          </div>
          <p className={`text-xs font-medium mt-0.5 ${isAdmin ? "text-amber-600" : "text-secondary"}`}>{hint}</p>
        </div>
      </div>
    </button>
  );
}
