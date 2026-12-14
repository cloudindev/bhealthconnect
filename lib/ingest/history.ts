import "server-only";
import { db } from "@/lib/db";
import { forEachLimited, localDate } from "@/lib/cron/auth";
import { getEvents, getSummary } from "@/lib/rook/client";
import { EVENT_TYPES, type PillarKey } from "@/lib/rook/config";
import { RookError } from "@/lib/rook/http";
import { ingestBulk, type BulkStats } from "./bulk";

/** ROOK solo sirve por API los últimos 90 días ("The oldest data that can be requested is 90 days old"). */
export const ROOK_HISTORY_DAYS = 89;
/** Al conectar una fuente por API, ROOK trae sola hasta 7 días anteriores (pre-existing data). */
const PRE_EXISTING_DAYS = 7;
const PILLARS: PillarKey[] = ["sleep", "physical", "body"];

export type HistoryStats = BulkStats & { requests: number; documents: number; empty: number; failed: number; timedOut: boolean; eventDays: number };

/**
 * Importación completa desde ROOK: resúmenes de los tres pilares de los últimos 90 días y
 * eventos desde 7 días antes de la conexión más antigua (antes ROOK no tiene nada de esa
 * fuente). Se guardan como raws `pull` y se procesan con las reglas normales: idempotente,
 * gana la versión mayor y los resúmenes combinados no se atribuyen a un dispositivo.
 */
export async function importHistory(profileId: string, opts: { days?: number; budgetMs?: number; now?: Date } = {}): Promise<HistoryStats> {
  const profile = await db.profile.findUniqueOrThrow({ where: { id: profileId }, select: { rookUserId: true, timeZone: true } });
  const now = opts.now ?? new Date();
  const deadline = Date.now() + (opts.budgetMs ?? 240_000);
  const days = Math.min(opts.days ?? ROOK_HISTORY_DAYS, ROOK_HISTORY_DAYS);
  const dates = Array.from({ length: days + 1 }, (_, i) => localDate(profile.timeZone, -i, now));

  const first = await db.connection.findFirst({ where: { profileId, status: { not: "DISCONNECTED" } }, orderBy: { connectedAt: "asc" }, select: { connectedAt: true } });
  const eventsFrom = first?.connectedAt ? localDate(profile.timeZone, -PRE_EXISTING_DAYS, first.connectedAt) : dates[0];
  const eventDates = dates.filter((d) => d >= eventsFrom);

  type Req = { date: string; pillar: PillarKey; type?: string };
  const reqs: Req[] = [
    ...dates.flatMap((date) => PILLARS.map((pillar) => ({ date, pillar }))),
    ...eventDates.flatMap((date) => PILLARS.flatMap((pillar) => (EVENT_TYPES[pillar] as readonly string[]).map((type) => ({ date, pillar, type })))),
  ];
  const docs: Record<string, unknown>[] = [];
  const s = { requests: 0, empty: 0, failed: 0 };
  const r = await forEachLimited(reqs, 4, deadline, async (q) => {
    s.requests++;
    try {
      const doc = q.type ? await getEvents(q.pillar, q.type, profile.rookUserId, q.date) : await getSummary(q.pillar, profile.rookUserId, q.date);
      if (doc) docs.push(doc as Record<string, unknown>);
      else s.empty++;
    } catch (e) {
      if (e instanceof RookError && e.unprocessable) s.empty++;
      else s.failed++;
    }
  });
  const stats = await ingestBulk(profileId, docs, "pull");
  return { ...stats, ...s, documents: docs.length, timedOut: r.timedOut, eventDays: eventDates.length };
}
