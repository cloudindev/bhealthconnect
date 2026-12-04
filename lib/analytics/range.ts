import { addDays, daysBetween } from "./trends";

export type RangeKey = "7" | "30" | "90" | "custom";
export type DateRange = { key: RangeKey; from: string; to: string; days: number; label: string };

const ISO = /^\d{4}-\d{2}-\d{2}$/;

/** Rango desde la URL (?range=7|30|90|custom&from&to). `today` en la zona del usuario. Puro. */
export function parseRange(sp: { range?: string; from?: string; to?: string }, today: string): DateRange {
  if (sp.range === "custom" && sp.from && ISO.test(sp.from)) {
    let to = sp.to && ISO.test(sp.to) ? sp.to : today;
    let from = sp.from;
    if (to > today) to = today;
    if (from > to) [from, to] = [to, from];
    if (daysBetween(from, to) > 730) from = addDays(to, -730);
    const days = daysBetween(from, to) + 1;
    return { key: "custom", from, to, days, label: `${days} días` };
  }
  const n = sp.range === "7" || sp.range === "90" ? Number(sp.range) : 30;
  return { key: String(n) as RangeKey, from: addDays(today, -(n - 1)), to: today, days: n, label: `Últimos ${n} días` };
}
