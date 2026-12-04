import "server-only";
import { db } from "@/lib/db";
import { hasScope } from "@/lib/consent";
import { addDays } from "./trends";

/** Tamaño mínimo de cohorte para mostrar agregados (evita reidentificación). */
export const MIN_COHORT = Number(process.env.ANALYTICS_MIN_COHORT ?? 5);

/**
 * Analítica agregada SOLO de usuarios con consentimiento b (uso anonimizado).
 * Devuelve agregados; nunca filas individuales.
 */
export async function cohortAnalytics(now = new Date()) {
  const candidates = await db.profile.findMany({ where: { deletedAt: null, consents: { some: { withdrawnAt: null } } }, select: { id: true, consents: true } });
  const ids = candidates.filter((p) => hasScope(p.consents, "research_anonymized")).map((p) => p.id);
  const n = ids.length;
  if (n < MIN_COHORT) return { n, enough: false as const };

  const today = now.toISOString().slice(0, 10);
  const from30 = addDays(today, -30);
  const from84 = addDays(today, -84);
  const [bySource, sleepDays, weekly] = await Promise.all([
    db.connection.groupBy({ by: ["dataSource"], where: { profileId: { in: ids }, status: "CONNECTED" }, _count: true }),
    db.dailyMetric.groupBy({ by: ["profileId"], where: { profileId: { in: ids }, pillar: "SLEEP", date: { gte: new Date(from30) } }, _count: true }),
    db.$queryRaw<Array<{ week: Date; sleep: number | null; hrv: number | null; users: bigint }>>`
      SELECT date_trunc('week', "date") AS week,
             avg(("metrics"->>'sleepTotalMin')::float) FILTER (WHERE "pillar" = 'SLEEP') AS sleep,
             avg(("metrics"->>'hrvRmssd')::float) FILTER (WHERE "pillar" = 'SLEEP') AS hrv,
             count(DISTINCT "profileId") AS users
      FROM "daily_metrics"
      WHERE "profileId" = ANY(${ids}::uuid[]) AND "date" >= ${new Date(from84)}
      GROUP BY 1 ORDER BY 1`,
  ]);
  const coverage = ids.length ? sleepDays.reduce((a, s) => a + Math.min(30, s._count), 0) / (ids.length * 30) : 0;
  return {
    n,
    enough: true as const,
    bySource: bySource.map((s) => ({ label: s.dataSource, value: s._count })).sort((a, b) => b.value - a.value),
    coverage,
    // Semanas con menos usuarios que el mínimo se omiten
    weekly: weekly
      .filter((w) => Number(w.users) >= MIN_COHORT)
      .map((w) => ({ date: w.week.toISOString().slice(0, 10), sleep: w.sleep, hrv: w.hrv, users: Number(w.users) })),
  };
}
