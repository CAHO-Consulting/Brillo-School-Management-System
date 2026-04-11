import { type ReactNode } from "react";

interface Props {
  children: ReactNode;
}

export function Shell({ children }: Props) {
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
