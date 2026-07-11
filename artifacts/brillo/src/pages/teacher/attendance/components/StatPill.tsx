export function StatPill({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className={`rounded-2xl px-3 py-2.5 text-center ${color}`}>
      <div className="text-xl font-bold" style={{ fontFamily: "Fraunces, serif" }}>{value}</div>
      <div className="text-xs font-medium mt-0.5">{label}</div>
    </div>
  );
}
