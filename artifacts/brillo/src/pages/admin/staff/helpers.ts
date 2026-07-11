import type { ClockRecord } from "@workspace/api-client-react";

export function buildClockStatusMap(records: ClockRecord[]): Map<number, string> {
  const map = new Map<number, string>();
  for (const r of records) {
    const existing = map.get(r.staffId);
    if (!existing || r.clockIn > existing) {
      map.set(r.staffId, r.clockOut ? "clocked_out" : "clocked_in");
    }
  }
  return map;
}

export function toDatetimeLocal(isoStr: string): string {
  const d = new Date(isoStr);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
