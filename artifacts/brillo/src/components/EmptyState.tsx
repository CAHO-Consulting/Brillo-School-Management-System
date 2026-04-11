interface Props {
  type: "messages" | "invoices" | "documents" | "activity" | "logs" | "students" | "staff" | "generic";
  message: string;
  className?: string;
}

function Illustration({ type }: { type: Props["type"] }) {
  const primary = "hsl(16, 80%, 46%)";
  const primaryLight = "hsl(16, 80%, 90%)";
  const secondary = "hsl(152, 45%, 40%)";
  const secondaryLight = "hsl(152, 45%, 88%)";
  const amber = "hsl(38, 75%, 55%)";
  const amberLight = "hsl(38, 75%, 90%)";

  switch (type) {
    case "messages":
      return (
        <svg width="80" height="80" viewBox="0 0 80 80" fill="none">
          <rect x="10" y="18" width="50" height="36" rx="8" fill={primaryLight} stroke={primary} strokeWidth="2" />
          <rect x="20" y="30" width="42" height="32" rx="8" fill={secondaryLight} stroke={secondary} strokeWidth="2" />
          <circle cx="33" cy="46" r="2.5" fill={secondary} />
          <circle cx="41" cy="46" r="2.5" fill={secondary} />
          <circle cx="49" cy="46" r="2.5" fill={secondary} />
        </svg>
      );

    case "invoices":
      return (
        <svg width="80" height="80" viewBox="0 0 80 80" fill="none">
          <rect x="18" y="10" width="44" height="56" rx="6" fill={primaryLight} stroke={primary} strokeWidth="2" />
          <line x1="28" y1="28" x2="52" y2="28" stroke={primary} strokeWidth="2" strokeLinecap="round" />
          <line x1="28" y1="36" x2="48" y2="36" stroke={primary} strokeWidth="2" strokeLinecap="round" opacity="0.5" />
          <line x1="28" y1="44" x2="44" y2="44" stroke={primary} strokeWidth="2" strokeLinecap="round" opacity="0.3" />
          <circle cx="54" cy="56" r="12" fill={secondaryLight} stroke={secondary} strokeWidth="2" />
          <path d="M50 56L53 59L58 53" stroke={secondary} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    case "documents":
      return (
        <svg width="80" height="80" viewBox="0 0 80 80" fill="none">
          <rect x="16" y="12" width="38" height="50" rx="4" fill={amberLight} stroke={amber} strokeWidth="2" />
          <rect x="26" y="18" width="38" height="50" rx="4" fill={primaryLight} stroke={primary} strokeWidth="2" />
          <line x1="34" y1="32" x2="56" y2="32" stroke={primary} strokeWidth="2" strokeLinecap="round" />
          <line x1="34" y1="40" x2="52" y2="40" stroke={primary} strokeWidth="2" strokeLinecap="round" opacity="0.5" />
          <line x1="34" y1="48" x2="48" y2="48" stroke={primary} strokeWidth="2" strokeLinecap="round" opacity="0.3" />
        </svg>
      );

    case "activity":
      return (
        <svg width="80" height="80" viewBox="0 0 80 80" fill="none">
          <circle cx="30" cy="30" r="16" fill={primaryLight} stroke={primary} strokeWidth="2" />
          <circle cx="30" cy="26" r="5" fill={primary} opacity="0.4" />
          <path d="M20 38C20 34 25 32 30 32C35 32 40 34 40 38" stroke={primary} strokeWidth="2" strokeLinecap="round" opacity="0.4" />
          <rect x="34" y="38" width="34" height="26" rx="6" fill={secondaryLight} stroke={secondary} strokeWidth="2" />
          <line x1="42" y1="48" x2="60" y2="48" stroke={secondary} strokeWidth="2" strokeLinecap="round" />
          <line x1="42" y1="54" x2="54" y2="54" stroke={secondary} strokeWidth="2" strokeLinecap="round" opacity="0.5" />
        </svg>
      );

    case "logs":
      return (
        <svg width="80" height="80" viewBox="0 0 80 80" fill="none">
          <rect x="14" y="16" width="52" height="48" rx="8" fill={primaryLight} stroke={primary} strokeWidth="2" />
          <circle cx="28" cy="34" r="4" fill={amber} />
          <circle cx="40" cy="34" r="4" fill={secondary} />
          <circle cx="52" cy="34" r="4" fill={primary} />
          <line x1="22" y1="48" x2="58" y2="48" stroke={primary} strokeWidth="1.5" strokeLinecap="round" opacity="0.3" />
          <line x1="22" y1="54" x2="50" y2="54" stroke={primary} strokeWidth="1.5" strokeLinecap="round" opacity="0.2" />
        </svg>
      );

    case "students":
    case "staff":
      return (
        <svg width="80" height="80" viewBox="0 0 80 80" fill="none">
          <circle cx="32" cy="28" r="10" fill={primaryLight} stroke={primary} strokeWidth="2" />
          <circle cx="32" cy="25" r="4" fill={primary} opacity="0.4" />
          <path d="M22 42C22 37 27 34 32 34C37 34 42 37 42 42" stroke={primary} strokeWidth="2" strokeLinecap="round" />
          <circle cx="52" cy="32" r="8" fill={secondaryLight} stroke={secondary} strokeWidth="2" />
          <circle cx="52" cy="30" r="3" fill={secondary} opacity="0.4" />
          <path d="M44 42C44 39 48 37 52 37C56 37 60 39 60 42" stroke={secondary} strokeWidth="2" strokeLinecap="round" />
          <rect x="20" y="50" width="40" height="8" rx="4" fill={amberLight} stroke={amber} strokeWidth="1.5" />
        </svg>
      );

    default:
      return (
        <svg width="80" height="80" viewBox="0 0 80 80" fill="none">
          <circle cx="40" cy="40" r="24" fill={primaryLight} stroke={primary} strokeWidth="2" />
          <circle cx="40" cy="36" r="6" fill={primary} opacity="0.3" />
          <path d="M28 52C28 46 34 42 40 42C46 42 52 46 52 52" stroke={primary} strokeWidth="2" strokeLinecap="round" opacity="0.3" />
        </svg>
      );
  }
}

export function EmptyState({ type, message, className = "" }: Props) {
  return (
    <div className={`flex flex-col items-center justify-center py-12 ${className}`}>
      <Illustration type={type} />
      <p className="text-sm text-muted-foreground mt-4 text-center max-w-48">{message}</p>
    </div>
  );
}
