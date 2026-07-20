export type DocStatus = "valid" | "expiring_soon" | "expired";

export function docStatus(expirationDate: string | null): DocStatus {
  if (!expirationDate) return "valid";
  const exp = new Date(expirationDate + "T00:00:00");
  const now = new Date();
  const daysUntil = Math.ceil((exp.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
  if (daysUntil < 0) return "expired";
  if (daysUntil <= 30) return "expiring_soon";
  return "valid";
}
