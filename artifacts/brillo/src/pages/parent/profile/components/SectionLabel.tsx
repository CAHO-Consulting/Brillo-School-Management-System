export function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="text-xs font-bold text-primary uppercase tracking-wider">
      {children}
    </h2>
  );
}
