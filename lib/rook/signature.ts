import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Firma de webhooks de ROOK (`X-ROOK-HASH`): HMAC-SHA256 en hex minúsculas con la
 * ROOK_WEBHOOK_SIGNING_KEY (no la secret key). El mensaje es la concatenación sin
 * separador de las partes; una parte ausente cuenta como "".
 */
export function computeRookHash(key: string, parts: Array<string | null | undefined>): string {
  return createHmac("sha256", key)
    .update(parts.map((p) => p ?? "").join(""))
    .digest("hex");
}

export function verifyRookHash(key: string, parts: Array<string | null | undefined>, header: string | null | undefined): boolean {
  if (!header) return false;
  const expected = Buffer.from(computeRookHash(key, parts), "utf8");
  const received = Buffer.from(header.trim().toLowerCase(), "utf8");
  if (expected.length !== received.length) return false;
  return timingSafeEqual(expected, received);
}

type Json = Record<string, unknown>;

const isObj = (v: unknown): v is Json => typeof v === "object" && v !== null && !Array.isArray(v);

/** Busca el primer `metadata.datetime_string` dentro del documento (resúmenes y eventos). */
export function documentDatetime(doc: unknown): string | null {
  const stack: unknown[] = [doc];
  while (stack.length) {
    const cur = stack.shift();
    if (Array.isArray(cur)) {
      stack.push(...cur);
    } else if (isObj(cur)) {
      const meta = cur.metadata;
      if (isObj(meta) && typeof meta.datetime_string === "string") return meta.datetime_string;
      for (const [k, v] of Object.entries(cur)) {
        if (k === "non_structured_data_array" || k.endsWith("_granular_data_array")) continue;
        if (typeof v === "object" && v !== null) stack.push(v);
      }
    }
  }
  return null;
}

/** Partes del mensaje firmado para notificaciones: client_uuid + user_id + action_datetime. */
export function notificationParts(n: Json): [string, string, string] {
  return [str(n.client_uuid), str(n.user_id), str(n.action_datetime)];
}

/** Partes del mensaje firmado para datos: client_uuid + user_id + metadata.datetime_string. */
export function dataParts(doc: Json): [string, string, string] {
  return [str(doc.client_uuid), str(doc.user_id), documentDatetime(doc) ?? ""];
}

function str(v: unknown): string {
  return typeof v === "string" ? v : "";
}
