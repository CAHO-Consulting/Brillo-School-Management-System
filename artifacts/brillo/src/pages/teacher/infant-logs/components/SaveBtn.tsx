import { useI18n } from "@/lib/i18n";

export function SaveBtn({ disabled, pending, label }: { disabled: boolean; pending: boolean; label: string }) {
  const { t } = useI18n();

  return (
    <button
      type="button"
      disabled={disabled}
      className="w-full bg-primary text-primary-foreground rounded-xl py-3 text-sm font-semibold disabled:opacity-50"
    >
      {pending ? t("logs.saving") : label}
    </button>
  );
}
