interface Props {
  firstName: string;
  lastName: string;
  size?: "sm" | "md" | "lg";
  colorIndex?: number;
}

const COLORS = [
  "bg-primary/30 text-primary",
  "bg-secondary/30 text-secondary",
  "bg-amber-200 text-amber-800",
  "bg-blue-200 text-blue-800",
  "bg-purple-200 text-purple-800",
  "bg-rose-200 text-rose-800",
];

export function Avatar({ firstName, lastName, size = "md", colorIndex = 0 }: Props) {
  const initials = `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
  const color = COLORS[colorIndex % COLORS.length];
  const sizes = { sm: "w-8 h-8 text-xs", md: "w-10 h-10 text-sm", lg: "w-12 h-12 text-base" };
  return (
    <div className={`${sizes[size]} ${color} rounded-full flex items-center justify-center font-bold shrink-0`}>
      {initials}
    </div>
  );
}
