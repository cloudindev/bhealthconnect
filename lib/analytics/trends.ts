/**
 * Analítica de evolución (sección 9). Todo puro y testeable. Lenguaje descriptivo,
 * nunca diagnóstico.
 */
import { mean } from "./combine";

export type Point = { date: string; value: number };

export const DISCLAIMER = "Información de bienestar, no sustituye consejo médico.";

const DAY = 86_400_000;
const toTime = (d: string) => Date.parse(`${d}T00:00:00Z`);
export const addDays = (d: string, n: number) => new Date(toTime(d) + n * DAY).toISOString().slice(0, 10);
export const daysBetween = (a: string, b: string) => Math.round((toTime(b) - toTime(a)) / DAY);

export function sd(xs: number[]): number | null {
  if (xs.length < 2) return null;
  const m = mean(xs)!;
  return Math.sqrt(xs.reduce((a, x) => a + (x - m) ** 2, 0) / (xs.length - 1));
}

export type Baseline = { ready: boolean; mean: number | null; sd: number | null; n: number; from: string | null; to: string | null };

/**
 * Línea base personal: media y desviación de los primeros 14 días con datos
 * (ventana de calendario desde el primer dato). Con menos de 7 días → "recogiendo línea base".
 */
export function baseline(series: Point[], opts: { window?: number; min?: number } = {}): Baseline {
  const window = opts.window ?? 14;
  const min = opts.min ?? 7;
  const sorted = [...series].sort((a, b) => a.date.localeCompare(b.date));
  if (!sorted.length) return { ready: false, mean: null, sd: null, n: 0, from: null, to: null };
  const from = sorted[0].date;
  const to = addDays(from, window - 1);
  const vals = sorted.filter((p) => p.date <= to).map((p) => p.value);
  const ready = vals.length >= min;
  return { ready, mean: ready ? mean(vals) : null, sd: ready ? sd(vals) : null, n: vals.length, from, to };
}

export type PeriodComparison = {
  current: number | null;
  previous: number | null;
  delta: number | null;
  deltaPct: number | null;
  daysCurrent: number;
  daysPrevious: number;
};

/** Periodo actual [from, to] frente al anterior de igual duración. */
export function comparePeriods(series: Point[], from: string, to: string): PeriodComparison {
  const len = daysBetween(from, to) + 1;
  const prevFrom = addDays(from, -len);
  const prevTo = addDays(from, -1);
  const cur = series.filter((p) => p.date >= from && p.date <= to).map((p) => p.value);
  const prev = series.filter((p) => p.date >= prevFrom && p.date <= prevTo).map((p) => p.value);
  const current = mean(cur);
  const previous = mean(prev);
  const delta = current !== null && previous !== null ? current - previous : null;
  return {
    current,
    previous,
    delta,
    deltaPct: delta !== null && previous ? (delta / Math.abs(previous)) * 100 : null,
    daysCurrent: cur.length,
    daysPrevious: prev.length,
  };
}

/** Media móvil de `window` días de calendario (solo con días con dato; null si no hay ninguno). */
export function movingAverage(series: Point[], window = 7): Array<Point & { avg: number | null }> {
  const sorted = [...series].sort((a, b) => a.date.localeCompare(b.date));
  return sorted.map((p) => {
    const start = addDays(p.date, -(window - 1));
    const vals = sorted.filter((q) => q.date >= start && q.date <= p.date).map((q) => q.value);
    return { ...p, avg: mean(vals) };
  });
}

/** Pendiente de regresión lineal (unidades por día). Necesita ≥ 3 puntos. */
export function linearSlope(series: Point[]): number | null {
  if (series.length < 3) return null;
  const t0 = toTime(series[0].date);
  const xs = series.map((p) => (toTime(p.date) - t0) / DAY);
  const ys = series.map((p) => p.value);
  const mx = mean(xs)!;
  const my = mean(ys)!;
  let num = 0;
  let den = 0;
  for (let i = 0; i < xs.length; i++) {
    num += (xs[i] - mx) * (ys[i] - my);
    den += (xs[i] - mx) ** 2;
  }
  return den ? num / den : null;
}

export type TrendWord = "sube" | "baja" | "estable";

/** Descripción de la tendencia: cambio total en el periodo frente a la variabilidad habitual. */
export function describeTrend(slope: number | null, days: number, typicalSd: number | null): TrendWord | null {
  if (slope === null) return null;
  const change = slope * days;
  const threshold = typicalSd ? typicalSd * 0.5 : 0;
  if (Math.abs(change) <= threshold || change === 0) return "estable";
  return change > 0 ? "sube" : "baja";
}

// ── Índice de recuperación ───────────────────────────────────────────────────

export type RecoveryComponent = "hrv" | "restingHr" | "sleepEfficiency" | "stress";
export type RecoveryWeights = Record<RecoveryComponent, number>;
/** v1: HRV (+) 35 %, FC reposo (−) 25 %, eficiencia de sueño (+) 25 %, estrés (−) 15 %. */
export const RECOVERY_WEIGHTS_V1: RecoveryWeights = { hrv: 0.35, restingHr: 0.25, sleepEfficiency: 0.25, stress: 0.15 };
const DIRECTION: Record<RecoveryComponent, 1 | -1> = { hrv: 1, restingHr: -1, sleepEfficiency: 1, stress: -1 };

export type RecoveryResult = { score: number; components: Partial<Record<RecoveryComponent, number>>; coverage: number } | null;

/**
 * Índice 0–100: z-scores frente a la línea base (con signo según el efecto), media
 * ponderada renormalizada sobre los componentes disponibles y escala 50 ± 15·z.
 * Necesita al menos HRV o FC en reposo.
 */
export function recoveryIndex(
  values: Partial<Record<RecoveryComponent, number | null | undefined>>,
  baselines: Partial<Record<RecoveryComponent, Baseline>>,
  weights: RecoveryWeights = RECOVERY_WEIGHTS_V1,
): RecoveryResult {
  const comps: Partial<Record<RecoveryComponent, number>> = {};
  let wsum = 0;
  let acc = 0;
  for (const k of Object.keys(weights) as RecoveryComponent[]) {
    const v = values[k];
    const b = baselines[k];
    if (v === null || v === undefined || !b?.ready || b.mean === null || !b.sd) continue;
    const z = Math.max(-3, Math.min(3, ((v - b.mean) / b.sd) * DIRECTION[k]));
    comps[k] = Math.round(z * 100) / 100;
    acc += z * weights[k];
    wsum += weights[k];
  }
  if (!wsum || (comps.hrv === undefined && comps.restingHr === undefined)) return null;
  const z = acc / wsum;
  return { score: Math.round(Math.max(0, Math.min(100, 50 + 15 * z))), components: comps, coverage: Math.round((wsum / Object.values(weights).reduce((a, b) => a + b, 0)) * 100) / 100 };
}

export function recoveryLabel(score: number): string {
  if (score >= 70) return "Por encima de tu habitual";
  if (score >= 45) return "En tu rango habitual";
  return "Por debajo de tu habitual";
}

// ── Series externas (biow) ──────────────────────────────────────────────────

/**
 * Preparada para superponer en el futuro sesiones/datos del biow sobre las gráficas.
 * SIN implementación: hoy no existe ninguna fuente que la cumpla.
 */
export interface ExternalSeries {
  id: string;
  label: string;
  kind: "events" | "daily";
  points(from: string, to: string): Promise<Array<{ date: string; value?: number; label?: string }>>;
}
