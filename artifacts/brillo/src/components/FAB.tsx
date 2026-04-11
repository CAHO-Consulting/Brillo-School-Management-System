import { Plus } from "lucide-react";

interface Props {
  onClick: () => void;
  icon?: React.ReactNode;
  label?: string;
}

export function FAB({ onClick, icon, label }: Props) {
  return (
    <button
      onClick={onClick}
      className="fixed bottom-24 right-5 z-30 flex items-center gap-2 bg-primary text-primary-foreground rounded-full shadow-lg active:scale-95 transition-transform"
      style={{ padding: label ? "12px 20px" : "16px" }}
    >
      {icon ?? <Plus className="w-5 h-5" />}
      {label && <span className="text-sm font-semibold">{label}</span>}
    </button>
  );
}
