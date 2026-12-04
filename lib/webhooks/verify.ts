import { dataParts, notificationParts, verifyRookHash } from "@/lib/rook/signature";
import type { RookConfig } from "@/lib/rook/config";

export const MAX_WEBHOOK_BYTES = 16 * 1024 * 1024;

export type Verdict =
  | { accept: true; signatureValid: boolean; warning?: string }
  | { accept: false; status: 400 | 401 | 413; reason: string; signatureValid: boolean };

/**
 * Decide si se acepta un webhook (puro, testeable). Orden:
 * 1) firma X-ROOK-HASH con ROOK_WEBHOOK_SIGNING_KEY (si falta la clave: solo sandbox, con warning)
 * 2) client_uuid debe coincidir con ROOK_CLIENT_UUID
 */
export function verifyWebhook(
  kind: "data" | "notification",
  body: Record<string, unknown>,
  header: string | null,
  cfg: Pick<RookConfig, "env" | "clientUuid" | "signingKey">,
): Verdict {
  const parts = kind === "data" ? dataParts(body) : notificationParts(body);
  let signatureValid = false;
  let warning: string | undefined;
  if (cfg.signingKey) {
    if (!header) return { accept: false, status: 401, reason: "missing_signature", signatureValid };
    signatureValid = verifyRookHash(cfg.signingKey, parts, header);
    if (!signatureValid) return { accept: false, status: 401, reason: "invalid_signature", signatureValid };
  } else if (cfg.env === "sandbox") {
    warning = "ROOK_WEBHOOK_SIGNING_KEY no configurada: webhook aceptado sin verificar firma (solo sandbox)";
  } else {
    return { accept: false, status: 401, reason: "signing_key_missing", signatureValid };
  }
  if (!cfg.clientUuid || body.client_uuid !== cfg.clientUuid) return { accept: false, status: 401, reason: "client_uuid_mismatch", signatureValid };
  return { accept: true, signatureValid, warning };
}
