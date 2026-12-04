import "server-only";
import { appUrl } from "@/lib/env";
import { EVENT_TYPES, PILLAR_PATH, rookConfig, type PillarKey } from "./config";
import { RookError, rookFetch } from "./http";
import { mockRook } from "./mock";
import {
  authorizedSourcesResponse,
  authorizerResponse,
  bindingResponse,
  messageResponse,
  rookDocument,
  usersStatusResponse,
  type AuthorizedSource,
  type AuthorizerResponse,
  type BindingResponse,
  type RookDocument,
} from "./schemas";

/**
 * Cliente tipado de ROOK (sección 4). Rutas exactas del contrato.
 * Con ROOK_MOCK=true todas las llamadas van a `mockRook` (sin red).
 */

const isMock = () => rookConfig().mock;
const enc = encodeURIComponent;

/** Estado/URL de autorización de una fuente. `redirectUrl` es una URL BASE: ROOK añade /client_uuid/<uuid>/user_id/<id>. */
export async function getAuthorizer(rookUserId: string, dataSource: string, redirectUrl = appUrl("/connect/callback")): Promise<AuthorizerResponse> {
  if (isMock()) return mockRook.getAuthorizer(rookUserId, dataSource, redirectUrl);
  const { data } = await rookFetch(`/api/v1/user_id/${enc(rookUserId)}/data_source/${enc(dataSource)}/authorizer`, {
    query: { redirect_url: redirectUrl },
    schema: authorizerResponse,
  });
  if (!data) throw new RookError("Respuesta vacía del authorizer", 204);
  return data;
}

export async function getAuthorizedSources(rookUserId: string): Promise<AuthorizedSource[]> {
  if (isMock()) return mockRook.getAuthorizedSources(rookUserId);
  const { data } = await rookFetch(`/api/v2/user_id/${enc(rookUserId)}/data_sources/authorized`, { schema: authorizedSourcesResponse });
  return data?.data_sources ?? [];
}

export async function setTimeZone(rookUserId: string, timeZone: string, offset: string): Promise<void> {
  if (isMock()) return mockRook.setTimeZone(rookUserId, timeZone);
  await rookFetch(`/api/v1/user_id/${enc(rookUserId)}/time_zone`, { method: "POST", body: { time_zone: timeZone, offset }, schema: messageResponse });
}

export async function revokeSource(rookUserId: string, dataSource: string): Promise<void> {
  if (isMock()) return mockRook.revokeSource(rookUserId, dataSource);
  try {
    await rookFetch(`/api/v1/user_id/${enc(rookUserId)}/data_sources/revoke_auth`, { method: "POST", body: { data_source: dataSource }, schema: messageResponse });
  } catch (e) {
    // 422 "The users permissions have been revoked or The user does not exist": ya no
    // hay nada que revocar (probado en sandbox). Revocar es idempotente para nosotros.
    if (e instanceof RookError && e.status === 422) return;
    throw e;
  }
}

/** Sal aleatoria de 4–6 caracteres alfanuméricos para el binding de la ROOK App. */
export function bindingSalt(random = Math.random): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
  const len = 4 + Math.floor(random() * 3);
  return Array.from({ length: len }, () => chars[Math.floor(random() * chars.length)]).join("");
}

/** Vincula la ROOK App (Apple Health / Health Connect). Devuelve QR (PNG base64) y universal link. */
export async function createAppBinding(rookUserId: string): Promise<BindingResponse> {
  if (isMock()) return mockRook.createAppBinding(rookUserId);
  const { data } = await rookFetch("/api/v1/extraction_app/binding/", {
    method: "POST",
    body: {
      user_id: rookUserId,
      salt: bindingSalt(),
      metadata: { client_name: "biow", tyc_url: appUrl("/legal/privacidad"), support_url: appUrl("/soporte"), complete_log_out: true },
    },
    schema: bindingResponse,
  });
  if (!data) throw new RookError("Respuesta vacía del binding", 204);
  // ROOK devuelve "data:image/png;base64, iVBOR…" (con espacio): lo normalizamos
  return { ...data, qr_code: data.qr_code.replace(/;base64,\s+/, ";base64,") };
}

/** Resumen diario de un pilar. 204 → null. 422 → RookError (no reintentar). */
export async function getSummary(pillar: PillarKey, rookUserId: string, date: string): Promise<RookDocument | null> {
  if (isMock()) return mockRook.getSummary(pillar, rookUserId, date);
  const { data } = await rookFetch(`/v2/processed_data/${PILLAR_PATH[pillar]}/summary`, { query: { user_id: rookUserId, date }, schema: rookDocument });
  return (data as RookDocument | null) ?? null;
}

export async function getEvents(pillar: PillarKey, type: string, rookUserId: string, date: string): Promise<RookDocument | null> {
  if (!(EVENT_TYPES[pillar] as readonly string[]).includes(type)) throw new RookError(`Tipo de evento no disponible por API: ${pillar}/${type}`, 400);
  if (isMock()) return mockRook.getEvents(pillar, type, rookUserId, date);
  const { data } = await rookFetch(`/v2/processed_data/${PILLAR_PATH[pillar]}/events/${type}`, { query: { user_id: rookUserId, date }, schema: rookDocument });
  return (data as RookDocument | null) ?? null;
}

/** Reenvía notificaciones rechazadas en un rango (formato YYYY-MM-DD). */
export async function resendRejected(start: string, finish: string): Promise<unknown> {
  if (isMock()) return mockRook.resendRejected();
  const { data } = await rookFetch("/api/v2/resend_rejected_notifications", { method: "POST", body: { start, finish }, schema: messageResponse });
  return data;
}

export async function getUsersStatus(): Promise<unknown> {
  if (isMock()) return mockRook.getUsersStatus();
  const { data } = await rookFetch("/api/v1/client/users/status", { schema: usersStatusResponse });
  return data;
}

export async function getUserInfo(rookUserId: string, date: string): Promise<unknown> {
  if (isMock()) return null;
  const { data } = await rookFetch("/v2/processed_data/user/info", { query: { user_id: rookUserId, date } });
  return data;
}

/**
 * Datos demográficos (POST /api/v2/user-information). Por minimización NO se usa:
 * a ROOK solo le llega el rookUserId. Se deja disponible por si biow lo decide.
 */
export async function setUserInformation(rookUserId: string, info: Record<string, unknown>): Promise<void> {
  if (isMock()) return;
  await rookFetch("/api/v2/user-information", { method: "POST", body: { user_id: rookUserId, ...info }, schema: messageResponse });
}
