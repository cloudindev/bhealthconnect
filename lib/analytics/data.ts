import "server-only";
import { cache } from "react";
import type { Profile } from "@prisma/client";
import { db } from "@/lib/db";
import { localDate } from "@/lib/cron/auth";
import type { NumericMetricKey } from "@/lib/rook/normalize";
import { combinedSeries, sourceOrder, type MetricRow, type SourcePrefs } from "./combine";
import { parseRange, type DateRange } from "./range";
import { clockHours, extractHrGranular } from "./intraday";
import { addDays, baseline, comparePeriods, recoveryIndex, type Baseline, type PeriodComparison, type Point, type RecoveryComponent } from "./trends";

export type SearchParams = { range?: string; from?: string; to?: string; source?: string };

/** Todas las métricas diarias del usuario (pequeño: ~3 filas/día) + preferencias. Cacheado por request. */
export const loadMetricRows = cache(async (profileId: string) => {
  const [rows, primary, profile] = await Promise.all([
    db.dailyMetric.findMany({ where: { profileId }, select: { date: true, source: true, pillar: true, metrics: true }, orderBy: { date: "asc" } }),
    db.connection.findFirst({ where: { profileId, isPrimary: true }, select: { dataSource: true } }),
    db.profile.findUnique({ where: { id: profileId }, select: { sourcePreferences: true } }),
  ]);
  const metricRows: MetricRow[] = rows.map((r) => ({ date: r.date.toISOString().slice(0, 10), source: r.source, pillar: r.pillar, metrics: r.metrics as Record<string, unknown> }));
  const prefs: SourcePrefs = { primary: primary?.dataSource ?? null, perMetric: (profile?.sourcePreferences ?? {}) as Record<string, string> };
  const sources = sourceOrder("_", [...new Set(metricRows.map((r) => r.source))], prefs);
  return { rows: metricRows, prefs, sources };
});

export type Dashboard = Awaited<ReturnType<typeof getDashboard>>;

/** Contexto de una página del panel: rango, fuente seleccionada y acceso a series. */
export async function getDashboard(profile: Pick<Profile, "id" | "timeZone">, sp: SearchParams) {
  const { rows, prefs, sources } = await loadMetricRows(profile.id);
  const today = localDate(profile.timeZone);
  const range: DateRange = parseRange(sp, today);
  const source = sp.source && sources.includes(sp.source) ? sp.source : null;

  /** Serie completa (todo el histórico) de una métrica, combinada o de la fuente elegida. */
  const full = (metric: NumericMetricKey): Point[] => combinedSeries(rows, metric, prefs, source ?? undefined).map(({ date, value }) => ({ date, value }));
  const inRange = (pts: Point[]) => pts.filter((p) => p.date >= range.from && p.date <= range.to);

  const stat = (metric: NumericMetricKey): { series: Point[]; cmp: PeriodComparison; base: Baseline } => {
    const all = full(metric);
    return { series: inRange(all), cmp: comparePeriods(all, range.from, range.to), base: baseline(all) };
  };

  return {
    range,
    source,
    sources,
    hasData: rows.length > 0,
    lastDate: rows.length ? rows[rows.length - 1].date : null,
    full,
    inRange,
    stat,
    /** Filas del rango (para gráficos de varias métricas del mismo día, p. ej. fases de sueño). */
    dayRows: (metrics: NumericMetricKey[]) => {
      const out = new Map<string, Record<string, number | string>>();
      for (const m of metrics) for (const p of inRange(full(m))) (out.get(p.date) ?? out.set(p.date, { date: p.date }).get(p.date)!)[m] = p.value;
      return [...out.values()].sort((a, b) => String(a.date).localeCompare(String(b.date)));
    },
    prevFrom: addDays(range.from, -range.days),
    /** Hora de acostarse/levantarse (horas decimales; acostarse antes de mediodía → +24). */
    clock: (field: "sleepStart" | "sleepEnd"): Point[] => {
      const best = new Map<string, { value: number; rank: number }>();
      for (const r of rows) {
        if (r.pillar !== "SLEEP" || (source && r.source !== source) || r.date < range.from || r.date > range.to) continue;
        let h = clockHours(r.metrics[field]);
        if (h === null) continue;
        if (field === "sleepStart" && h < 12) h += 24;
        const rank = sourceOrder("sleepTotalMin", sources, prefs).indexOf(r.source);
        const cur = best.get(r.date);
        if (!cur || rank < cur.rank) best.set(r.date, { value: Math.round(h * 100) / 100, rank });
      }
      return [...best].map(([date, v]) => ({ date, value: v.value })).sort((a, b) => a.date.localeCompare(b.date));
    },
    /** Índice de recuperación diario (todo el histórico) con sus líneas base. */
    recovery: (): Point[] => {
      const comp: Record<RecoveryComponent, Point[]> = { hrv: full("hrvRmssd"), restingHr: full("restingHr"), sleepEfficiency: full("sleepEfficiency"), stress: full("stressAvg") };
      const bases = Object.fromEntries(Object.entries(comp).map(([k, v]) => [k, baseline(v)])) as Record<RecoveryComponent, Baseline>;
      const byDate = new Map<string, Partial<Record<RecoveryComponent, number>>>();
      for (const [k, pts] of Object.entries(comp) as Array<[RecoveryComponent, Point[]]>) for (const p of pts) (byDate.get(p.date) ?? byDate.set(p.date, {}).get(p.date)!)[k] = p.value;
      const out: Point[] = [];
      for (const [date, vals] of [...byDate].sort(([a], [b]) => a.localeCompare(b))) {
        const r = recoveryIndex(vals, bases);
        if (r) out.push({ date, value: r.score });
      }
      return out;
    },
  };
}

/** FC intradía del último día con resumen físico (o del día pedido). */
export async function loadIntradayHr(profileId: string, source: string | null, day?: string) {
  const raws = await db.rawPayload.findMany({
    where: {
      profileId,
      dataStructure: "physical_summary",
      processedAt: { not: null },
      ...(source ? { source } : {}),
      ...(day ? { datetime: { gte: new Date(`${addDays(day, -1)}T12:00:00Z`), lte: new Date(`${addDays(day, 1)}T12:00:00Z`) } } : {}),
    },
    orderBy: [{ datetime: "desc" }, { receivedAt: "desc" }],
    take: 5,
    select: { payload: true, datetime: true, source: true },
  });
  for (const r of raws) {
    const points = extractHrGranular(r.payload);
    if (points.length > 4) return { points, date: r.datetime?.toISOString().slice(0, 10) ?? null, source: r.source };
  }
  return null;
}
