export function msToHours(ms: number): string {
  const h = Math.floor(ms / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  return `${h}h ${m.toString().padStart(2, "0")}m`;
}

export function fmtStartDate(iso: string | null): string {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString(undefined, { month: "short", year: "numeric" });
}

export function fmtWeekRange(isoDate: string): string {
  const start = new Date(isoDate + "T12:00:00");
  const end   = new Date(start);
  end.setDate(start.getDate() + 6);
  const opts: Intl.DateTimeFormatOptions = { month: "short", day: "numeric" };
  return `${start.toLocaleDateString(undefined, opts)} – ${end.toLocaleDateString(undefined, opts)}`;
}

export function hoursLabel(h: number): string {
  const wh = Math.floor(h);
  const wm = Math.round((h - wh) * 60);
  return `${wh}h${wm > 0 ? ` ${wm.toString().padStart(2, "0")}m` : ""}`;
}
