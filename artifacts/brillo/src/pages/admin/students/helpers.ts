export function docStatus(expirationDate: string | null): "valid" | "expiring_soon" | "expired" {
  if (!expirationDate) return "valid";
  const exp = new Date(expirationDate + "T00:00:00");
  const daysUntil = Math.ceil((exp.getTime() - Date.now()) / 86_400_000);
  if (daysUntil < 0) return "expired";
  if (daysUntil <= 30) return "expiring_soon";
  return "valid";
}
