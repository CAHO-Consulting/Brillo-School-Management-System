export function fmtAge(dob: string, t: (k: string, p?: Record<string, string | number>) => string): string {
  const birth = new Date(dob);
  const now = new Date();
  const totalMonths =
    (now.getFullYear() - birth.getFullYear()) * 12 +
    (now.getMonth() - birth.getMonth());
  const years = Math.floor(totalMonths / 12);
  const months = totalMonths % 12;
  if (years === 0) return t("profile.age_months", { months });
  if (months === 0) return t("profile.age_years", { years });
  return t("profile.age_years_months", { years, months });
}
