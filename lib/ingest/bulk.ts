import "server-only";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { documentDatetime } from "@/lib/rook/signature";
import { canonicalSource, deviceNamesOf, findField, normalizeDocument, parseRookDatetime, shouldOverwrite, type NormalizedEvent, type NormalizedSummary } from "@/lib/rook/normalize";
import { deviceBySource } from "@/lib/devices";
import { fillSummary, sourceMapper, touchConnection, upsertEvent, upsertSummary } from "./process";

type Json = Record<string, unknown>;
export type BulkStats = { created: number; updated: number; skipped: number; errors: number };

/**
 * Ingesta masiva (backfill del mock, seed, reprocesado): misma regla de idempotencia que
 * el webhook, pero con pocas consultas: raws en lote, lectura previa de lo existente y
 * createMany para lo nuevo. Las actualizaciones (raras) van una a una.
 */
function sourceOf(doc: Json): string | null {
  const arr = findField(doc, "sources_of_data_array");
  return Array.isArray(arr) && typeof arr[0] === "string" ? canonicalSource(arr[0]) : null;
}

export async function ingestBulk(profileId: string, docs: Json[], kind: "mock" | "pull" = "mock"): Promise<BulkStats> {
  const stats: BulkStats = { created: 0, updated: 0, skipped: 0, errors: 0 };
  const sources = new Set<string>();
  const names = new Map<string, Set<string>>();
  for (let i = 0; i < docs.length; i += 200) {
    const chunk = docs.slice(i, i + 200);
    const raws = await db.rawPayload.createManyAndReturn({
      data: chunk.map((b) => ({
        kind,
        profileId,
        rookUserId: typeof b.user_id === "string" ? b.user_id : null,
        dataStructure: typeof b.data_structure === "string" ? b.data_structure : null,
        source: sourceOf(b),
        documentVersion: typeof b.document_version === "number" ? b.document_version : null,
        datetime: parseRookDatetime(documentDatetime(b)),
        payload: b as Prisma.InputJsonValue,
        signatureValid: true,
        processedAt: new Date(),
      })),
      select: { id: true },
    });
    await applyDocs(profileId, chunk.map((doc, j) => ({ doc, rawId: raws[j].id })), stats, sources, names);
  }
  for (const s of sources) await touchConnection(profileId, s, [...(names.get(s) ?? [])]);
  return stats;
}

async function applyDocs(profileId: string, items: Array<{ doc: unknown; rawId: string }>, stats: BulkStats, sources: Set<string>, names = new Map<string, Set<string>>()) {
  const summaries: Array<{ s: NormalizedSummary; rawId: string }> = [];
  const events: Array<{ e: NormalizedEvent; rawId: string }> = [];
  const partials: Array<{ s: NormalizedSummary; rawId: string }> = [];
  const errored: string[] = [];
  const owner = await sourceMapper(profileId);
  for (const { doc, rawId } of items) {
    const n = normalizeDocument(doc);
    if (!n.ok) {
      stats.errors++;
      errored.push(rawId);
      continue;
    }
    if (n.summary) n.summary.source = owner(n.summary.source);
    for (const ev of n.events) ev.source = owner(ev.source);
    for (const s of n.partials ?? []) {
      s.source = owner(s.source);
      if (deviceBySource(s.source)) partials.push({ s, rawId });
    }
    if (n.summary) summaries.push({ s: n.summary, rawId });
    const src = n.summary?.source ?? n.events[0]?.source;
    if (src && !n.combined) for (const d of deviceNamesOf(doc)) (names.get(src) ?? names.set(src, new Set()).get(src)!).add(d);
    for (const e of n.events) events.push({ e, rawId });
  }
  if (errored.length) await db.rawPayload.updateMany({ where: { id: { in: errored } }, data: { error: "normalize_failed" } });
  await applySummaries(profileId, summaries, stats);
  // Después de los resúmenes propios: solo rellenan lo que falte
  for (const { s, rawId } of partials) stats[await fillSummary(profileId, s, rawId)]++;
  await applyEvents(profileId, events, stats);
  summaries.forEach(({ s }) => sources.add(s.source));
  events.forEach(({ e }) => sources.add(e.source));
}

/**
 * Regenera las tablas normalizadas de un usuario desde RawPayload (desde `from`, o todo).
 * Borra lo normalizado del periodo y vuelve a aplicar los raws aceptados en orden de llegada.
 */
export async function reprocessUser(profileId: string, from?: string): Promise<BulkStats & { raws: number }> {
  const fromDate = from ? new Date(`${from}T00:00:00Z`) : undefined;
  await db.$transaction([
    db.dailyMetric.deleteMany({ where: { profileId, ...(fromDate ? { date: { gte: fromDate } } : {}) } }),
    db.healthEvent.deleteMany({ where: { profileId, ...(fromDate ? { datetime: { gte: fromDate } } : {}) } }),
  ]);
  const stats: BulkStats = { created: 0, updated: 0, skipped: 0, errors: 0 };
  const sources = new Set<string>();
  // Margen de un día: el datetime del raw puede caer en otro día por la zona horaria
  const since = fromDate ? new Date(fromDate.getTime() - 86_400_000) : undefined;
  let cursor: string | undefined;
  let raws = 0;
  for (;;) {
    const batch = await db.rawPayload.findMany({
      where: { profileId, kind: { in: ["data", "pull", "mock"] }, ...(since ? { datetime: { gte: since } } : {}) },
      orderBy: [{ receivedAt: "asc" }, { id: "asc" }],
      take: 200,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
      select: { id: true, payload: true },
    });
    if (!batch.length) break;
    raws += batch.length;
    await applyDocs(profileId, batch.map((r) => ({ doc: r.payload, rawId: r.id })), stats, sources);
    await db.rawPayload.updateMany({ where: { id: { in: batch.map((r) => r.id) } }, data: { processedAt: new Date() } });
    cursor = batch[batch.length - 1].id;
  }
  return { ...stats, raws };
}

async function applySummaries(profileId: string, items: Array<{ s: NormalizedSummary; rawId: string }>, stats: BulkStats) {
  if (!items.length) return;
  // Dentro del lote, gana la versión mayor (y a igualdad, la última)
  const latest = new Map<string, { s: NormalizedSummary; rawId: string }>();
  for (const it of items) {
    const k = `${it.s.date}|${it.s.pillar}|${it.s.source}`;
    const prev = latest.get(k);
    if (prev && !shouldOverwrite(it.s.documentVersion, prev.s.documentVersion)) stats.skipped++;
    else {
      if (prev) stats.skipped++;
      latest.set(k, it);
    }
  }
  const dates = [...new Set([...latest.values()].map(({ s }) => s.date))].map((d) => new Date(`${d}T00:00:00Z`));
  const existing = await db.dailyMetric.findMany({ where: { profileId, date: { in: dates } }, select: { date: true, pillar: true, source: true, documentVersion: true } });
  const stored = new Map(existing.map((e) => [`${e.date.toISOString().slice(0, 10)}|${e.pillar}|${e.source}`, e.documentVersion]));
  const toCreate: Prisma.DailyMetricCreateManyInput[] = [];
  for (const [k, { s, rawId }] of latest) {
    if (!stored.has(k)) {
      toCreate.push({ profileId, date: new Date(`${s.date}T00:00:00Z`), pillar: s.pillar, source: s.source, documentVersion: s.documentVersion, metrics: s.metrics as Prisma.InputJsonValue, rawPayloadId: rawId });
    } else {
      stats[await upsertSummary(profileId, s, rawId)]++;
    }
  }
  if (toCreate.length) {
    const r = await db.dailyMetric.createMany({ data: toCreate, skipDuplicates: true });
    stats.created += r.count;
    stats.skipped += toCreate.length - r.count;
  }
}

async function applyEvents(profileId: string, items: Array<{ e: NormalizedEvent; rawId: string }>, stats: BulkStats) {
  const parsed = items.flatMap(({ e, rawId }) => {
    const datetime = parseRookDatetime(e.datetime);
    return datetime ? [{ e, rawId, datetime }] : [];
  });
  if (!parsed.length) return;
  const times = parsed.map((p) => p.datetime.getTime());
  const existing = await db.healthEvent.findMany({
    where: { profileId, datetime: { gte: new Date(Math.min(...times)), lte: new Date(Math.max(...times)) } },
    select: { type: true, datetime: true, source: true },
  });
  const key = (type: string, d: Date, source: string) => `${type}|${d.getTime()}|${source}`;
  const stored = new Set(existing.map((x) => key(x.type, x.datetime, x.source)));
  const toCreate = new Map<string, Prisma.HealthEventCreateManyInput>();
  for (const { e, rawId, datetime } of parsed) {
    const k = key(e.type, datetime, e.source);
    if (stored.has(k)) {
      stats[await upsertEvent(profileId, e, rawId)]++;
      continue;
    }
    const prev = toCreate.get(k);
    if (prev && !shouldOverwrite(e.documentVersion, prev.documentVersion)) {
      stats.skipped++;
      continue;
    }
    if (prev) stats.skipped++;
    toCreate.set(k, { profileId, type: e.type, datetime, source: e.source, pillar: e.pillar, documentVersion: e.documentVersion, data: e.data as Prisma.InputJsonValue, rawPayloadId: rawId });
  }
  if (toCreate.size) {
    const r = await db.healthEvent.createMany({ data: [...toCreate.values()], skipDuplicates: true });
    stats.created += r.count;
    stats.skipped += toCreate.size - r.count;
  }
}
