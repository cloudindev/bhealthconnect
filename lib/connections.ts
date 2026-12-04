import "server-only";
import type { Connection, ConnectionStatus, Profile } from "@prisma/client";
import { db } from "@/lib/db";
import { appUrl } from "@/lib/env";
import { APP_SOURCES, deviceBySource, enabledDevices, sourceVariants } from "@/lib/devices";
import { createAppBinding, getAuthorizedSources, getAuthorizer, revokeSource } from "@/lib/rook/client";
import { isAuthorizerSource } from "@/lib/rook/config";
import type { BindingResponse } from "@/lib/rook/schemas";

/** Fuentes habilitadas según feature flags (Whoop/Dexcom requieren pasos extra con ROOK). */
export function availableDevices() {
  return enabledDevices({ FEATURE_WHOOP: process.env.FEATURE_WHOOP === "true", FEATURE_DEXCOM: process.env.FEATURE_DEXCOM === "true" });
}

export function isEnabledSource(source: string): boolean {
  return availableDevices().some((d) => d.dataSource === source);
}

export type StartResult = { kind: "redirect"; url: string } | { kind: "already" } | { kind: "app" };

/**
 * Inicia la autorización de una fuente API: devuelve la URL de ROOK o "already" si ya
 * estaba autorizada. Crea/actualiza la Connection en PENDING.
 */
export async function startAuthorization(profile: Pick<Profile, "id" | "rookUserId">, source: string): Promise<StartResult> {
  if (!isEnabledSource(source)) throw new Error("Fuente no disponible");
  if (APP_SOURCES.includes(source)) return { kind: "app" };
  if (!isAuthorizerSource(source)) throw new Error("Fuente no autorizable por API");

  const res = await getAuthorizer(profile.rookUserId, source, appUrl("/connect/callback"));
  if (res.authorized) {
    await upsertStatus(profile.id, source, "CONNECTED");
    return { kind: "already" };
  }
  if (!res.authorization_url) throw new Error("ROOK no devolvió authorization_url");
  await db.connection.upsert({
    where: { profileId_dataSource: { profileId: profile.id, dataSource: source } },
    update: { status: "PENDING", lastError: null },
    create: { profileId: profile.id, dataSource: source, status: "PENDING" },
  });
  return { kind: "redirect", url: res.authorization_url };
}

async function upsertStatus(profileId: string, dataSource: string, status: ConnectionStatus, lastError: string | null = null) {
  const now = new Date();
  return db.connection.upsert({
    where: { profileId_dataSource: { profileId, dataSource } },
    update: { status, lastError, ...(status === "CONNECTED" ? { connectedAt: now } : {}) },
    create: { profileId, dataSource, status, lastError, connectedAt: status === "CONNECTED" ? now : null },
  });
}

/**
 * Sincroniza el estado real con ROOK (fuente de verdad). Devuelve las fuentes que
 * pasan a CONNECTED en esta llamada (para animación / email de "conexión correcta").
 */
export async function syncConnectionsFromRook(profile: Pick<Profile, "id" | "rookUserId">): Promise<{ newlyConnected: string[]; connections: Connection[] }> {
  const sources = await getAuthorizedSources(profile.rookUserId);
  const existing = await db.connection.findMany({ where: { profileId: profile.id } });
  const byName = new Map(existing.map((c) => [c.dataSource, c]));
  const newlyConnected: string[] = [];

  for (const s of sources) {
    const dev = deviceBySource(s.data_source);
    if (!dev) continue; // fuentes que no ofrecemos (p. ej. "Garmin Connect" duplicada)
    const current = byName.get(dev.dataSource);
    if (s.authorized && current?.status !== "CONNECTED") {
      await upsertStatus(profile.id, dev.dataSource, "CONNECTED");
      newlyConnected.push(dev.dataSource);
    } else if (!s.authorized && current?.status === "CONNECTED" && !APP_SOURCES.includes(dev.dataSource)) {
      // ROOK ya no la tiene autorizada (revocada desde la app del fabricante)
      await upsertStatus(profile.id, dev.dataSource, "DISCONNECTED", "Autorización revocada en origen");
    }
  }
  if (newlyConnected.length) {
    await db.auditLog.create({ data: { actorId: profile.id, action: "connection.connected", target: profile.id, meta: { sources: newlyConnected } } });
    await markInvitesConnected(profile.id);
  }
  const connections = await db.connection.findMany({ where: { profileId: profile.id }, orderBy: { createdAt: "asc" } });
  return { newlyConnected, connections };
}

async function markInvitesConnected(profileId: string) {
  await db.invite.updateMany({ where: { profileId, status: { in: ["PENDING", "OPENED"] } }, data: { status: "CONNECTED" } });
}

/** Vincula la ROOK App (Apple Health / Health Connect): QR + universal link. */
export async function startAppBinding(profile: Pick<Profile, "id" | "rookUserId">, source: string): Promise<BindingResponse> {
  if (!APP_SOURCES.includes(source)) throw new Error("Solo para fuentes de la app ROOK");
  const binding = await createAppBinding(profile.rookUserId);
  await db.connection.upsert({
    where: { profileId_dataSource: { profileId: profile.id, dataSource: source } },
    update: { status: "PENDING" },
    create: { profileId: profile.id, dataSource: source, status: "PENDING" },
  });
  return binding;
}

async function ownedConnection(profileId: string, connectionId: string) {
  const c = await db.connection.findUnique({ where: { id: connectionId } });
  if (!c || c.profileId !== profileId) throw new Error("Conexión no encontrada");
  return c;
}

export async function disconnect(profile: Pick<Profile, "id" | "rookUserId">, connectionId: string) {
  const c = await ownedConnection(profile.id, connectionId);
  // Revocar en ROOK; si falla por la red, no marcamos como desconectada
  if (isAuthorizerSource(c.dataSource) || APP_SOURCES.includes(c.dataSource)) await revokeSource(profile.rookUserId, c.dataSource);
  await db.connection.update({ where: { id: c.id }, data: { status: "DISCONNECTED", isPrimary: false, lastError: null } });
  await db.auditLog.create({ data: { actorId: profile.id, action: "connection.disconnected", target: c.id, meta: { source: c.dataSource } } });
}

/**
 * Elimina un dispositivo de la cuenta: revoca en ROOK (idempotente) y borra la conexión
 * junto con sus datos (métricas, eventos, raws e incidencias de esa fuente).
 */
export async function removeConnection(profile: Pick<Profile, "id" | "rookUserId">, connectionId: string) {
  const c = await ownedConnection(profile.id, connectionId);
  if (isAuthorizerSource(c.dataSource) || APP_SOURCES.includes(c.dataSource)) await revokeSource(profile.rookUserId, c.dataSource);
  const source = { in: sourceVariants(c.dataSource) };
  const [metrics, events, raws] = await db.$transaction([
    db.dailyMetric.deleteMany({ where: { profileId: profile.id, source } }),
    db.healthEvent.deleteMany({ where: { profileId: profile.id, source } }),
    db.rawPayload.deleteMany({ where: { profileId: profile.id, source } }),
    db.incident.deleteMany({ where: { profileId: profile.id, dataSource: source } }),
    db.connection.delete({ where: { id: c.id } }),
  ]);
  await db.auditLog.create({
    data: { actorId: profile.id, action: "connection.removed", target: c.id, meta: { source: c.dataSource, metrics: metrics.count, events: events.count, raws: raws.count } },
  });
}

export async function renameConnection(profileId: string, connectionId: string, nickname: string) {
  await ownedConnection(profileId, connectionId);
  await db.connection.update({ where: { id: connectionId }, data: { nickname: nickname.trim().slice(0, 60) || null } });
}

/** Solo una conexión principal por cuenta. */
export async function setPrimary(profileId: string, connectionId: string) {
  await ownedConnection(profileId, connectionId);
  await db.$transaction([
    db.connection.updateMany({ where: { profileId }, data: { isPrimary: false } }),
    db.connection.update({ where: { id: connectionId }, data: { isPrimary: true } }),
  ]);
}

export async function listConnections(profileId: string) {
  return db.connection.findMany({ where: { profileId }, orderBy: [{ isPrimary: "desc" }, { createdAt: "asc" }] });
}
