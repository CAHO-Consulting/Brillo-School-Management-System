import { type ReactNode } from "react";
import { useIsDesktop } from "@/hooks/useMediaQuery";

interface Props {
  children: ReactNode;
}

export function Shell({ children }: Props) {
  const isDesktop = useIsDesktop();

  if (isDesktop) {
    return (
      <div className="min-h-screen bg-background flex flex-col">
        {children}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-muted/30 flex items-start justify-center">
      <div
        className="relative w-full bg-background flex flex-col min-h-screen"
        style={{ maxWidth: 430 }}
      >
        {children}
      </div>
    </div>
  );
}
