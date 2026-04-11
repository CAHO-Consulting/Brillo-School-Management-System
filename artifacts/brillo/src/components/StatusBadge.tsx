interface Props {
  status: string;
  className?: string;
}

type BadgeStyle = { bg: string; text: string; label: string };

const STYLES: Record<string, BadgeStyle> = {
  not_here: { bg: "bg-amber-100", text: "text-amber-700", label: "Not Here Yet" },
  checked_in: { bg: "bg-secondary/15", text: "text-secondary", label: "Checked In" },
  checked_out: { bg: "bg-muted", text: "text-muted-foreground", label: "Checked Out" },
  absent: { bg: "bg-muted", text: "text-muted-foreground", label: "Absent" },
  due: { bg: "bg-amber-100", text: "text-amber-700", label: "Due" },
  overdue: { bg: "bg-destructive/10", text: "text-destructive", label: "Overdue" },
  paid: { bg: "bg-secondary/15", text: "text-secondary", label: "Paid" },
  void: { bg: "bg-muted", text: "text-muted-foreground", label: "Void" },
  valid: { bg: "bg-secondary/15", text: "text-secondary", label: "Valid" },
  expiring_soon: { bg: "bg-amber-100", text: "text-amber-700", label: "Expiring Soon" },
  expired: { bg: "bg-destructive/10", text: "text-destructive", label: "Expired" },
  clocked_in: { bg: "bg-secondary/15", text: "text-secondary", label: "Clocked In" },
  clocked_out: { bg: "bg-muted", text: "text-muted-foreground", label: "Clocked Out" },
  pending: { bg: "bg-amber-100", text: "text-amber-700", label: "Pending" },
  approved: { bg: "bg-secondary/15", text: "text-secondary", label: "Approved" },
  denied: { bg: "bg-destructive/10", text: "text-destructive", label: "Denied" },
};

export function StatusBadge({ status, className = "" }: Props) {
  const s = STYLES[status] ?? { bg: "bg-muted", text: "text-muted-foreground", label: status };
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${s.bg} ${s.text} ${className}`}>
      {s.label}
    </span>
  );
}
