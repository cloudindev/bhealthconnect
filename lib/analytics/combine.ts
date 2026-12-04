import { SOURCE_PRIORITY } from "@/lib/devices";
import type { NumericMetricKey } from "@/lib/rook/normalize";

export type MetricRow = { date: string; source: string; metrics: Record<string, unknown> };
export type SourcePrefs = { primary?: string | null; perMetric?: Partial<Record<string, string>> };

/**
 * Orden de fuentes para una métrica: preferencia del usuario para esa métrica →
 * wearable principal → SOURCE_PRIORITY → resto alfabético. Puro.
 */
export function sourceOrder(metric: string, available: string[], prefs: SourcePrefs = {}): string[] {
  const rank = (s: string) => {
    if (prefs.perMetric?.[metric] === s) return -2;
    if (prefs.primary === s) return -1;
    const i = (SOURCE_PRIORITY as readonly string[]).indexOf(s);
    return i === -1 ? 100 : i;
  };
  return [...new Set(available)].sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));
}

/** Serie diaria combinada de una métrica (una fuente por día según el orden). */
export function combinedSeries(rows: MetricRow[], metric: NumericMetricKey, prefs: SourcePrefs = {}, onlySource?: string): Array<{ date: string; value: number; source: string }> {
  const byDate = new Map<string, Map<string, number>>();
  for (const r of rows) {
    if (onlySource && r.source !== onlySource) continue;
    const v = r.metrics[metric];
    if (typeof v !== "number" || !Number.isFinite(v)) continue;
    let m = byDate.get(r.date);
    if (!m) byDate.set(r.date, (m = new Map()));
    m.set(r.source, v);
  }
  const out: Array<{ date: string; value: number; source: string }> = [];
  for (const [date, m] of [...byDate].sort(([a], [b]) => a.localeCompare(b))) {
    const src = sourceOrder(metric, [...m.keys()], prefs)[0];
    out.push({ date, value: m.get(src)!, source: src });
  }
  return out;
}

export function mean(xs: number[]): number | null {
  return xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null;
}
