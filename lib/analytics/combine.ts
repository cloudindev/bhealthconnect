import { SOURCE_PRIORITY } from "@/lib/devices";
import type { NumericMetricKey } from "@/lib/rook/normalize";

export type MetricRow = { date: string; source: string; pillar?: string; metrics: Record<string, unknown> };

/** Pilar del que se toma cada métrica cuando varios la traen (p. ej. la FC en reposo nocturna). */
const SLEEP_FIRST = new Set(["restingHr", "hrvRmssd", "hrvSdnn", "spo2Avg", "respRate", "skinTempC", "avgHr"]);
export function preferredPillar(metric: string): string | null {
  if (metric.startsWith("sleep") || SLEEP_FIRST.has(metric)) return "SLEEP";
  return null;
}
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
  const fromPreferred = new Set<string>();
  const pref = preferredPillar(metric);
  for (const r of rows) {
    if (onlySource && r.source !== onlySource) continue;
    const v = r.metrics[metric];
    if (typeof v !== "number" || !Number.isFinite(v)) continue;
    let m = byDate.get(r.date);
    if (!m) byDate.set(r.date, (m = new Map()));
    const k = `${r.date}|${r.source}`;
    const isPref = pref !== null && r.pillar === pref;
    if (fromPreferred.has(k) && !isPref) continue; // ya hay valor del pilar preferido
    if (isPref) fromPreferred.add(k);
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

/**
 * Dispositivo cuyos datos se muestran. No hay vista combinada: un dispositivo puede ser de
 * otra persona y sus medidas no son comparables. Gana el pedido (si existe), luego el
 * principal y luego el primero en el orden recomendado (`sources` ya viene ordenado).
 */
export function pickSource(sources: string[], wanted?: string | null, primary?: string | null): string | null {
  if (wanted && sources.includes(wanted)) return wanted;
  if (primary && sources.includes(primary)) return primary;
  return sources[0] ?? null;
}
