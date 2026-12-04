import type { WeeklyKpi } from "@/emails/weekly-summary";
import type { NumericMetricKey } from "@/lib/rook/normalize";
import { combinedSeries, mean, type MetricRow, type SourcePrefs } from "./combine";

type Def = { key: NumericMetricKey; label: string; higherIsBetter: boolean; fmt: (v: number) => string; delta: (d: number) => string };

const nf = new Intl.NumberFormat("es-ES", { maximumFractionDigits: 0 });
const sign = (d: number) => (d > 0 ? "+" : d < 0 ? "−" : "±");
const hm = (min: number) => `${Math.floor(min / 60)} h ${String(Math.round(min % 60)).padStart(2, "0")} min`;

export const WEEKLY_METRICS: Def[] = [
  { key: "sleepTotalMin", label: "Sueño medio", higherIsBetter: true, fmt: hm, delta: (d) => `${sign(d)}${Math.round(Math.abs(d))} min` },
  { key: "restingHr", label: "FC en reposo", higherIsBetter: false, fmt: (v) => `${Math.round(v)} lpm`, delta: (d) => `${sign(d)}${Math.round(Math.abs(d))} lpm` },
  { key: "hrvRmssd", label: "HRV", higherIsBetter: true, fmt: (v) => `${Math.round(v)} ms`, delta: (d) => `${sign(d)}${Math.round(Math.abs(d))} ms` },
  { key: "steps", label: "Pasos al día", higherIsBetter: true, fmt: (v) => nf.format(v), delta: (d) => `${sign(d)}${nf.format(Math.abs(d))}` },
];

/** KPIs de la semana [start, end] frente a los 7 días anteriores. Puro. */
export function weeklyKpis(rows: MetricRow[], start: string, end: string, prevStart: string, prefs: SourcePrefs = {}): WeeklyKpi[] {
  const kpis: WeeklyKpi[] = [];
  for (const d of WEEKLY_METRICS) {
    const s = combinedSeries(rows, d.key, prefs);
    const cur = mean(s.filter((p) => p.date >= start && p.date <= end).map((p) => p.value));
    if (cur === null) continue;
    const prev = mean(s.filter((p) => p.date >= prevStart && p.date < start).map((p) => p.value));
    const diff = prev === null ? null : cur - prev;
    kpis.push({
      label: d.label,
      value: d.fmt(cur),
      delta: diff === null ? null : d.delta(diff),
      good: diff === null || Math.abs(diff) < 1e-9 ? null : d.higherIsBetter ? diff > 0 : diff < 0,
    });
  }
  return kpis;
}
