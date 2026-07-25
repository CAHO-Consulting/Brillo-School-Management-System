import { useI18n } from "@/lib/i18n";

interface Props {
  status: string;
  className?: string;
}

type BadgeStyle = { bg: string; text: string };

const STYLES: Record<string, BadgeStyle> = {
  not_here:     { bg: "bg-amber-100",       text: "text-amber-700" },
  checked_in:   { bg: "bg-secondary/15",    text: "text-secondary" },
  checked_out:  { bg: "bg-muted",           text: "text-muted-foreground" },
  absent:       { bg: "bg-muted",           text: "text-muted-foreground" },
  due:          { bg: "bg-amber-100",       text: "text-amber-700" },
  overdue:      { bg: "bg-destructive/10",  text: "text-destructive" },
  paid:         { bg: "bg-secondary/15",    text: "text-secondary" },
  void:         { bg: "bg-muted",           text: "text-muted-foreground" },
  valid:        { bg: "bg-secondary/15",    text: "text-secondary" },
  expiring_soon:{ bg: "bg-amber-100",       text: "text-amber-700" },
  expired:      { bg: "bg-destructive/10",  text: "text-destructive" },
  clocked_in:   { bg: "bg-secondary/15",    text: "text-secondary" },
  clocked_out:  { bg: "bg-muted",           text: "text-muted-foreground" },
  pending:      { bg: "bg-amber-100",       text: "text-amber-700" },
  approved:     { bg: "bg-secondary/15",    text: "text-secondary" },
  denied:       { bg: "bg-destructive/10",  text: "text-destructive" },
  active:       { bg: "bg-secondary/15",    text: "text-secondary" },
  withdrawn:    { bg: "bg-muted",           text: "text-muted-foreground" },
  archived:     { bg: "bg-muted",           text: "text-muted-foreground" },
};

export function StatusBadge({ status, className = "" }: Props) {
  const { t } = useI18n();
  const s = STYLES[status] ?? { bg: "bg-muted", text: "text-muted-foreground" };
  const label = t(`status.${status}`, {});
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${s.bg} ${s.text} ${className}`}>
      {label === `status.${status}` ? status : label}
    </span>
  );
}
