import { useEffect, type ReactNode } from "react";
import { ArrowLeft, X } from "lucide-react";

export function InvSheetWrap({ title, subtitle, step, totalSteps, onBack, onClose, children, footer }: {
  title: string;
  subtitle: string;
  step: number;
  totalSteps: number;
  onBack?: () => void;
  onClose: () => void;
  children: ReactNode;
  footer: ReactNode;
}) {
  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-30 flex flex-col justify-end">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-background rounded-t-3xl shadow-2xl flex flex-col" style={{ maxHeight: "92dvh" }}>
        <div className="w-10 h-1 bg-border rounded-full mx-auto mt-3 shrink-0" />
        <div className="px-5 pt-3 pb-2 border-b border-border shrink-0">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              {onBack && (
                <button onClick={onBack} className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-accent text-muted-foreground">
                  <ArrowLeft className="w-4 h-4" />
                </button>
              )}
              <div>
                <h2 className="text-base font-semibold text-foreground" style={{ fontFamily: "Fraunces, serif" }}>{title}</h2>
                <p className="text-xs text-muted-foreground">{subtitle}</p>
              </div>
            </div>
            <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-accent text-muted-foreground">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="flex gap-1.5 mt-3">
            {Array.from({ length: totalSteps }).map((_, i) => (
              <div key={i} className={`h-1.5 rounded-full transition-all duration-300 ${i < step ? "bg-primary" : "bg-muted"} ${i === step - 1 ? "flex-1" : "w-5"}`} />
            ))}
          </div>
        </div>
        <div className="overflow-y-auto flex-1 px-5 py-4">{children}</div>
        <div className="px-5 pt-3 pb-5 border-t border-border shrink-0">{footer}<div className="pb-safe h-1" /></div>
      </div>
    </div>
  );
}
