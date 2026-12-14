import "server-only";
import { after, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { processDataPayload, processNotificationPayload, storeRaw } from "@/lib/ingest/process";
import { rateLimit } from "@/lib/ratelimit";
import { rookConfig } from "@/lib/rook/config";
import { DISCARDED_STRUCTURES } from "@/lib/rook/normalize";
import { rookDocument, rookNotification } from "@/lib/rook/schemas";
import { MAX_WEBHOOK_BYTES, verifyWebhook } from "./verify";

const json = (status: number, body: Record<string, unknown>) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

/** Tamaño máximo que guardamos de un payload rechazado (no confiable). */
const REJECTED_KEEP_BYTES = 256 * 1024;

/**
 * Webhook de ROOK (datos o notificaciones). Responde rápido (< 2 s): guarda el raw y
 * procesa con after(). Nunca registra payloads, firmas ni claves en logs.
 */
export async function handleRookWebhook(req: Request, kind: "data" | "notification"): Promise<Response> {
  const ip = (req.headers.get("x-forwarded-for")?.split(",")[0] ?? req.headers.get("x-real-ip") ?? "unknown").trim();
  if (!(await rateLimit("webhook", ip, 1200, "1 m")).success) return json(429, { error: "rate_limited" });

  const declared = Number(req.headers.get("content-length") ?? 0);
  if (declared > MAX_WEBHOOK_BYTES) return json(413, { error: "payload_too_large" });
  const text = await req.text();
  const bytes = Buffer.byteLength(text, "utf8");
  if (bytes > MAX_WEBHOOK_BYTES) return json(413, { error: "payload_too_large" });

  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return json(400, { error: "invalid_json" });
  }
  if (!isObj(body)) return json(400, { error: "invalid_json" });

  const cfg = rookConfig();
  const verdict = verifyWebhook(kind, body, req.headers.get("x-rook-hash"), cfg);
  if (!verdict.accept) {
    // Se registra el intento (sin asociarlo a ningún usuario) y se responde 401
    await storeRaw({
      kind,
      body: bytes > REJECTED_KEEP_BYTES ? { truncated: true, bytes } : body,
      profileId: null,
      signatureValid: verdict.signatureValid,
      error: verdict.reason,
    });
    console.warn(`[webhook:${kind}] rechazado: ${verdict.reason}`);
    return json(verdict.status, { error: verdict.reason });
  }
  if (verdict.warning) console.warn(`[webhook:${kind}] ${verdict.warning}`);
  // ROOK Scores / Signals: no los usamos; 200 para que ROOK no reintente, sin guardar nada
  if (typeof body.data_structure === "string" && DISCARDED_STRUCTURES.has(body.data_structure)) return json(200, { ok: true, ignored: "not_used" });

  const userId = typeof body.user_id === "string" ? body.user_id : "";
  const profile = userId ? await db.profile.findUnique({ where: { rookUserId: userId }, select: { id: true, deletedAt: true } }) : null;
  if (!profile || profile.deletedAt) {
    // 200 para que ROOK no reintente; no guardamos datos de salud de usuarios desconocidos
    await storeRaw({ kind, body, profileId: null, signatureValid: verdict.signatureValid, error: "unknown_user", redact: true });
    return json(200, { ok: true, ignored: "unknown_user" });
  }

  const shape = (kind === "data" ? rookDocument : rookNotification).safeParse(body);
  const raw = await storeRaw({ kind, body, profileId: profile.id, signatureValid: verdict.signatureValid, error: shape.success ? null : "invalid_payload" });
  if (!shape.success) return json(200, { ok: true, ignored: "invalid_payload" });

  after(async () => {
    if (kind === "data") await processDataPayload(raw.id);
    else await processNotificationPayload(raw.id);
  });
  return json(200, { ok: true });
}
