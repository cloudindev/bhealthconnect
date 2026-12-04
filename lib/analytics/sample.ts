import { generateMockHistory } from "@/lib/rook/mock-data";
import { normalizeDocument, type MetricKey } from "@/lib/rook/normalize";
import type { MetricRow } from "./combine";
import { METRICS, type MetricMeta } from "./metrics";

/**
 * Datos de ejemplo para los apartados sin datos (p. ej. Apple Health sin sueño ni pulso).
 * Se generan al vuelo, de forma determinista por usuario, y NUNCA se guardan: no
 * aparecen en exportaciones, analítica de admin ni en la BD. La UI muestra siempre un aviso.
 */
export type MetricGroup = MetricMeta["group"];
export const METRIC_GROUPS: MetricGroup[] = ["Sueño", "Corazón", "Actividad", "Cuerpo"];

/** Fuente ficticia de las filas de ejemplo en la vista combinada (va la última en prioridad). */
export const SAMPLE_SOURCE = "Ejemplo";

function keysOf(group: MetricGroup): MetricKey[] {
  const keys = Object.entries(METRICS)
    .filter(([, m]) => m?.group === group)
    .map(([k]) => k as MetricKey);
  return group === "Sueño" ? [...keys, "sleepStart", "sleepEnd"] : keys;
}

/** Grupos sin ningún valor en las filas (de la fuente elegida, o de todas). */
export function missingGroups(rows: MetricRow[], onlySource?: string | null): MetricGroup[] {
  const present = new Set<string>();
  for (const r of rows) {
    if (onlySource && r.source !== onlySource) continue;
    for (const [k, v] of Object.entries(r.metrics)) if (typeof v === "number" && Number.isFinite(v)) present.add(k);
  }
  return METRIC_GROUPS.filter((g) => !keysOf(g).some((k) => present.has(k)));
}

/** Filas de ejemplo (solo las métricas de `groups`) etiquetadas con `source`. */
export function sampleRows(o: { seed: string; endDate: string; days: number; groups: MetricGroup[]; source: string }): MetricRow[] {
  if (!o.groups.length) return [];
  const keep = new Set<string>(o.groups.flatMap(keysOf));
  // "Apple Health" en el mock genera los tres pilares (sueño, actividad con pulso, cuerpo)
  const docs = generateMockHistory({ userId: `sample|${o.seed}`, clientUuid: "sample", source: "Apple Health", endDate: o.endDate, days: Math.min(400, Math.max(1, o.days)) });
  const rows: MetricRow[] = [];
  for (const doc of docs) {
    const n = normalizeDocument(doc);
    if (!n.ok || !n.summary) continue;
    const metrics = Object.fromEntries(Object.entries(n.summary.metrics).filter(([k]) => keep.has(k)));
    if (Object.keys(metrics).length) rows.push({ date: n.summary.date, source: o.source, pillar: n.summary.pillar, metrics });
  }
  return rows;
}

/** "sueño y corazón" */
export function groupList(groups: MetricGroup[]): string {
  const names = groups.map((g) => g.toLowerCase());
  return names.length > 1 ? `${names.slice(0, -1).join(", ")} y ${names.at(-1)}` : (names[0] ?? "");
}
