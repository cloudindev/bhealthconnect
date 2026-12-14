import "server-only";
import { Prisma, type ConnectionStatus, type IncidentSeverity, type RawPayload } from "@prisma/client";
import { db } from "@/lib/db";
import { deviceBySource, ownerSource } from "@/lib/devices";
import { sendReconnectEmail } from "@/lib/notify/reconnect";
import { canonicalSource, deviceNamesOf, normalizeDocument, parseRookDatetime, shouldOverwrite, type NormalizedEvent, type NormalizedSummary } from "@/lib/rook/normalize";
import { documentDatetime } from "@/lib/rook/signature";

type Json = Record<string, unknown>;
const isObj = (v: unknown): v is Json => typeof v === "object" && v !== null && !Array.isArray(v);
const toJson = (v: unknown) => v as Prisma.InputJsonValue;

export type UpsertOutcome = "created" | "updated" | "skipped";
export type ProcessResult = { ok: boolean; error?: string; outcomes: UpsertOutcome[] };

/** Guarda el payload tal cual (nunca se pierde el raw). Extrae metadatos para filtrar/reprocesar. */
export async function storeRaw(input: {
  kind: "data" | "notification" | "pull" | "mock";
  body: Json;
  profileId: string | null;
  signatureValid: boolean;
  error?: string | null;
  redact?: boolean;
}): Promise<RawPayload> {
  const b = input.body;
  const datetime = input.kind === "notification" ? parseRookDatetime(b.action_datetime) : parseRookDatetime(documentDatetime(b));
  return db.rawPayload.create({
    data: {
      kind: input.kind,
      profileId: input.profileId,
      rookUserId: typeof b.user_id === "string" ? b.user_id.slice(0, 100) : null,
      dataStructure: typeof b.data_structure === "string" ? b.data_structure.slice(0, 60) : typeof b.action === "string" ? b.action.slice(0, 60) : null,
      source: typeof b.data_source === "string" ? canonicalSource(b.data_source) : null,
      documentVersion: typeof b.document_version === "number" ? Math.trunc(b.document_version) : null,
      datetime,
      // Un usuario desconocido (p. ej. cuenta borrada) no deja datos de salud: solo metadatos
      payload: input.redact ? { redacted: true, data_structure: b.data_structure ?? null, action: b.action ?? null } : toJson(b),
      signatureValid: input.signatureValid,
      error: input.error ?? null,
    },
  });
}

export async function upsertSummary(profileId: string, s: NormalizedSummary, rawPayloadId: string, retry = true): Promise<UpsertOutcome> {
  const key = { profileId, date: new Date(`${s.date}T00:00:00Z`), pillar: s.pillar, source: s.source };
  const existing = await db.dailyMetric.findUnique({ where: { profileId_date_pillar_source: key }, select: { id: true, documentVersion: true } });
  if (existing && !shouldOverwrite(s.documentVersion, existing.documentVersion)) return "skipped";
  const data = { documentVersion: s.documentVersion, metrics: toJson(s.metrics), rawPayloadId };
  if (existing) {
    // Condición en el WHERE: evita que una versión menor concurrente pise a una mayor
    const r = await db.dailyMetric.updateMany({ where: { id: existing.id, documentVersion: { lte: s.documentVersion } }, data });
    return r.count ? "updated" : "skipped";
  }
  try {
    await db.dailyMetric.create({ data: { ...key, ...data } });
    return "created";
  } catch (e) {
    if (retry && e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") return upsertSummary(profileId, s, rawPayloadId, false);
    throw e;
  }
}

export async function upsertEvent(profileId: string, ev: NormalizedEvent, rawPayloadId: string, retry = true): Promise<UpsertOutcome> {
  const datetime = parseRookDatetime(ev.datetime);
  if (!datetime) return "skipped";
  const key = { profileId, type: ev.type, datetime, source: ev.source };
  const existing = await db.healthEvent.findUnique({ where: { profileId_type_datetime_source: key }, select: { id: true, documentVersion: true } });
  if (existing && !shouldOverwrite(ev.documentVersion, existing.documentVersion)) return "skipped";
  const data = { pillar: ev.pillar, documentVersion: ev.documentVersion, data: toJson(ev.data), rawPayloadId };
  if (existing) {
    const r = await db.healthEvent.updateMany({ where: { id: existing.id, documentVersion: { lte: ev.documentVersion } }, data });
    return r.count ? "updated" : "skipped";
  }
  try {
    await db.healthEvent.create({ data: { ...key, ...data } });
    return "created";
  } catch (e) {
    if (retry && e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") return upsertEvent(profileId, ev, rawPayloadId, false);
    throw e;
  }
}

/**
 * Valores rescatados de un resumen combinado: rellenan las métricas que falten en el día de
 * esa fuente, sin pisar nada. Si no hay fila, se crea con versión 0 para que cualquier
 * resumen propio de la fuente (versión ≥ 1) la sustituya.
 */
export async function fillSummary(profileId: string, s: NormalizedSummary, rawPayloadId: string): Promise<UpsertOutcome> {
  const key = { profileId, date: new Date(`${s.date}T00:00:00Z`), pillar: s.pillar, source: s.source };
  const existing = await db.dailyMetric.findUnique({ where: { profileId_date_pillar_source: key }, select: { id: true, metrics: true } });
  if (!existing) {
    try {
      await db.dailyMetric.create({ data: { ...key, documentVersion: 0, metrics: toJson(s.metrics), rawPayloadId } });
      return "created";
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") return fillSummary(profileId, s, rawPayloadId);
      throw e;
    }
  }
  const current = isObj(existing.metrics) ? existing.metrics : {};
  const missing = Object.fromEntries(Object.entries(s.metrics).filter(([k]) => current[k] === undefined || current[k] === null));
  if (!Object.keys(missing).length) return "skipped";
  await db.dailyMetric.update({ where: { id: existing.id }, data: { metrics: toJson({ ...current, ...missing }) } });
  return "updated";
}

/** Llegan datos de una fuente: actualiza `lastDataAt` y reactiva conexiones pendientes o paradas. */
/** Une nombres de aparatos: los nuevos primero, sin repetir, máximo 5. */
export function mergeDeviceNames(current: string[], incoming: string[]): string[] {
  return [...new Set([...incoming, ...current])].slice(0, 5);
}

export async function touchConnection(profileId: string, source: string, deviceNames: string[] = []) {
  const dev = deviceBySource(source);
  if (!dev) return;
  const now = new Date();
  const current = await db.connection.findUnique({ where: { profileId_dataSource: { profileId, dataSource: dev.dataSource } }, select: { status: true, deviceNames: true } });
  if (!current) {
    await db.connection.create({ data: { profileId, dataSource: dev.dataSource, status: "CONNECTED", connectedAt: now, lastDataAt: now, deviceNames: mergeDeviceNames([], deviceNames) } });
    return;
  }
  const revive = current.status === "PENDING" || current.status === "STALLED";
  const names = mergeDeviceNames(current.deviceNames, deviceNames);
  const namesChanged = names.join("\u0000") !== current.deviceNames.join("\u0000");
  await db.connection.update({
    where: { profileId_dataSource: { profileId, dataSource: dev.dataSource } },
    data: { lastDataAt: now, ...(namesChanged ? { deviceNames: names } : {}), ...(revive ? { status: "CONNECTED", lastError: null, connectedAt: now } : {}) },
  });
  if (current.status === "STALLED") {
    await db.incident.updateMany({ where: { profileId, dataSource: dev.dataSource, action: "user_data_sync_stalled", resolvedAt: null }, data: { resolvedAt: now } });
  }
}

/** Traduce la fuente de ROOK a la conexión del usuario (Fitbit ↔ Google Health, ver `ownerSource`). */
export async function sourceMapper(profileId: string): Promise<(source: string) => string> {
  const owned = (await db.connection.findMany({ where: { profileId, dataSource: { in: ["Fitbit", "Google Health"] } }, select: { dataSource: true } })).map((c) => c.dataSource);
  return (source) => ownerSource(source, owned);
}

/** Normaliza un documento y lo aplica (idempotente por document_version). */
export async function ingestDocument(profileId: string, doc: unknown, rawPayloadId: string): Promise<ProcessResult> {
  const n = normalizeDocument(doc);
  if (!n.ok) return { ok: false, error: n.error, outcomes: [] };
  const owner = await sourceMapper(profileId);
  if (n.summary) n.summary.source = owner(n.summary.source);
  for (const ev of n.events) ev.source = owner(ev.source);
  const outcomes: UpsertOutcome[] = [];
  const sources = new Set<string>();
  if (n.summary) {
    outcomes.push(await upsertSummary(profileId, n.summary, rawPayloadId));
    sources.add(n.summary.source);
  }
  for (const s of n.partials ?? []) {
    s.source = owner(s.source);
    if (deviceBySource(s.source)) outcomes.push(await fillSummary(profileId, s, rawPayloadId));
  }
  for (const ev of n.events) {
    outcomes.push(await upsertEvent(profileId, ev, rawPayloadId));
    sources.add(ev.source);
  }
  // Un combinado mezcla aparatos de varias fuentes: sus nombres no describen ninguna
  const names = n.combined ? [] : deviceNamesOf(doc);
  for (const s of sources) await touchConnection(profileId, s, names);
  return { ok: true, outcomes };
}

/** Procesa un RawPayload de datos ya guardado. Nunca lanza: registra el error en el raw. */
export async function processDataPayload(rawId: string): Promise<ProcessResult> {
  const raw = await db.rawPayload.findUnique({ where: { id: rawId } });
  if (!raw?.profileId) return { ok: false, error: "raw sin usuario", outcomes: [] };
  try {
    const r = await ingestDocument(raw.profileId, raw.payload, raw.id);
    const n = r.ok ? normalizeDocument(raw.payload) : null;
    const source = n?.ok ? (n.summary?.source ?? n.events[0]?.source ?? null) : null;
    await db.rawPayload.update({ where: { id: raw.id }, data: { processedAt: new Date(), error: r.ok ? null : r.error?.slice(0, 300), ...(source ? { source } : {}) } });
    return r;
  } catch (e) {
    const error = e instanceof Error ? e.message.slice(0, 300) : "error";
    await db.rawPayload.update({ where: { id: raw.id }, data: { error } }).catch(() => {});
    console.error("[ingest] fallo procesando raw", raw.id, error);
    return { ok: false, error, outcomes: [] };
  }
}

// ── Notificaciones ────────────────────────────────────────────────────────────

const STATUS_BY_ACTION: Partial<Record<string, ConnectionStatus>> = {
  user_connected: "CONNECTED",
  user_disconnected: "DISCONNECTED",
  user_permission_failed: "PERMISSION_FAILED",
  user_data_sync_stalled: "STALLED",
};
const INCIDENT_BY_ACTION: Partial<Record<string, IncidentSeverity>> = {
  user_permission_failed: "WARN",
  user_data_sync_stalled: "WARN",
  user_shared_account_detected: "WARN",
  data_transmission_failed: "ERROR",
  user_deleted: "INFO",
};
const RECONNECT_ACTIONS = new Set(["user_permission_failed", "user_data_sync_stalled"]);

function severityOf(action: string, level: unknown): IncidentSeverity | null {
  const l = typeof level === "string" ? level.toLowerCase() : "";
  if (l === "error") return "ERROR";
  if (l === "warn" || l === "warning") return INCIDENT_BY_ACTION[action] === "ERROR" ? "ERROR" : "WARN";
  return INCIDENT_BY_ACTION[action] ?? null;
}

export type NotificationOutcome = { ok: boolean; action?: string; incidentId?: string; status?: ConnectionStatus; error?: string };

/** Aplica una notificación de ROOK: estado de Connection, AuditLog, Incident y email de reconexión. */
export async function processNotificationPayload(rawId: string): Promise<NotificationOutcome> {
  const raw = await db.rawPayload.findUnique({ where: { id: rawId } });
  if (!raw?.profileId || !isObj(raw.payload)) return { ok: false, error: "raw sin usuario" };
  const p = raw.payload;
  const action = typeof p.action === "string" ? p.action : "unknown";
  const dev = typeof p.data_source === "string" && p.data_source ? deviceBySource(canonicalSource(p.data_source)) : undefined;
  const source = dev?.dataSource ?? (typeof p.data_source === "string" && p.data_source ? canonicalSource(p.data_source) : null);
  const at = parseRookDatetime(p.action_datetime) ?? new Date();
  try {
    let status: ConnectionStatus | undefined;
    const next = STATUS_BY_ACTION[action];
    if (next && dev) {
      const current = await db.connection.findUnique({ where: { profileId_dataSource: { profileId: raw.profileId, dataSource: dev.dataSource } } });
      // Los reintentos de ROOK pueden llegar tarde: una caída anterior a la última
      // (re)conexión no cuenta, y un "connected" antiguo no deshace una desconexión posterior.
      const apply =
        !current ||
        (next === "CONNECTED" ? current.status !== "DISCONNECTED" || current.updatedAt <= at : !current.connectedAt || current.connectedAt <= at);
      if (apply) {
        const lastError = next === "PERMISSION_FAILED" ? "Permisos revocados en origen" : next === "STALLED" ? "Sin sincronizar desde hace días" : null;
        await db.connection.upsert({
          where: { profileId_dataSource: { profileId: raw.profileId, dataSource: dev.dataSource } },
          update: { status: next, lastError, ...(next === "CONNECTED" ? { connectedAt: at } : {}), ...(next === "DISCONNECTED" ? { isPrimary: false } : {}) },
          create: { profileId: raw.profileId, dataSource: dev.dataSource, status: next, lastError, connectedAt: next === "CONNECTED" ? at : null },
        });
        status = next;
      }
      if (next === "CONNECTED") {
        await db.invite.updateMany({ where: { profileId: raw.profileId, status: { in: ["PENDING", "OPENED"] } }, data: { status: "CONNECTED" } });
        await db.incident.updateMany({ where: { profileId: raw.profileId, dataSource: dev.dataSource, resolvedAt: null, action: { in: [...RECONNECT_ACTIONS] } }, data: { resolvedAt: new Date() } });
      }
    }
    await db.auditLog.create({ data: { actorId: null, action: `rook.${action}`.slice(0, 80), target: raw.profileId, meta: { source, level: p.level ?? null, rawId: raw.id } } });

    let incidentId: string | undefined;
    const severity = severityOf(action, p.level);
    if (severity) {
      // Una incidencia abierta por usuario+fuente+acción (las repetidas no se duplican)
      const open = await db.incident.findFirst({ where: { profileId: raw.profileId, dataSource: source, action, resolvedAt: null }, select: { id: true } });
      const message = typeof p.message === "string" ? p.message.slice(0, 500) : null;
      incidentId = open?.id ?? (await db.incident.create({ data: { profileId: raw.profileId, action, dataSource: source, severity, message } })).id;
      if (RECONNECT_ACTIONS.has(action) && dev) await sendReconnectEmail(incidentId);
    }
    await db.rawPayload.update({ where: { id: raw.id }, data: { processedAt: new Date(), error: null } });
    return { ok: true, action, incidentId, status };
  } catch (e) {
    const error = e instanceof Error ? e.message.slice(0, 300) : "error";
    await db.rawPayload.update({ where: { id: raw.id }, data: { error } }).catch(() => {});
    console.error("[ingest] fallo procesando notificación", raw.id, error);
    return { ok: false, error };
  }
}
