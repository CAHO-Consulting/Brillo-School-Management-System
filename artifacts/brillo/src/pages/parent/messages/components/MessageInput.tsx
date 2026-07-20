import { Send } from "lucide-react";
import { useI18n } from "@/lib/i18n";

export function MessageInput({ value, onChange, onSend, disabled }: {
  value: string;
  onChange: (value: string) => void;
  onSend: () => void;
  disabled: boolean;
}) {
  const { t } = useI18n();

  return (
    <div className="px-4 pb-4 pt-2 flex items-end gap-2 shrink-0 border-t border-border">
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={t("messages.placeholder")}
        rows={1}
        className="flex-1 bg-muted border border-border rounded-2xl px-4 py-2.5 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-primary/30"
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey && value.trim()) {
            e.preventDefault();
            onSend();
          }
        }}
      />
      <button
        onClick={onSend}
        disabled={!value.trim() || disabled}
        className="w-9 h-9 bg-primary text-primary-foreground rounded-full flex items-center justify-center disabled:opacity-40 shrink-0"
      >
        <Send className="w-4 h-4" />
      </button>
    </div>
  );
}
