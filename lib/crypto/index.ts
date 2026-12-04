import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";

/** Clave maestra (32 bytes base64). Derivamos subclaves por propósito para no reutilizarla. */
function masterKey(): Buffer {
  const raw = process.env.APP_ENCRYPTION_KEY;
  if (!raw) throw new Error("APP_ENCRYPTION_KEY no configurada");
  const key = Buffer.from(raw, "base64");
  if (key.length !== 32) throw new Error("APP_ENCRYPTION_KEY debe ser de 32 bytes en base64");
  return key;
}

function subkey(purpose: string): Buffer {
  return createHmac("sha256", masterKey()).update(`bhc:${purpose}`).digest();
}

/** AES-256-GCM a nivel de campo. Formato: v1.<iv>.<tag>.<ciphertext> (base64url). */
export function encryptField(plain: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", subkey("field"), iv);
  const ct = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  return ["v1", iv.toString("base64url"), cipher.getAuthTag().toString("base64url"), ct.toString("base64url")].join(".");
}

export function decryptField(token: string): string {
  const [v, iv, tag, ct] = token.split(".");
  if (v !== "v1" || !iv || !tag || !ct) throw new Error("Formato cifrado no válido");
  const decipher = createDecipheriv("aes-256-gcm", subkey("field"), Buffer.from(iv, "base64url"));
  decipher.setAuthTag(Buffer.from(tag, "base64url"));
  return Buffer.concat([decipher.update(Buffer.from(ct, "base64url")), decipher.final()]).toString("utf8");
}

/** Valor firmado (HMAC) para cookies: <payload base64url>.<firma>. Con caducidad. */
export function signValue(value: string, ttlSeconds: number, now = Date.now()): string {
  const payload = Buffer.from(JSON.stringify({ v: value, e: now + ttlSeconds * 1000 })).toString("base64url");
  const sig = createHmac("sha256", subkey("cookie")).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}

export function verifySignedValue(signed: string | undefined | null, now = Date.now()): string | null {
  if (!signed) return null;
  const [payload, sig] = signed.split(".");
  if (!payload || !sig) return null;
  const expected = createHmac("sha256", subkey("cookie")).update(payload).digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const { v, e } = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as { v: string; e: number };
    return e > now ? v : null;
  } catch {
    return null;
  }
}

/** Token aleatorio de 32 bytes (base64url) y su hash sha256 (lo único que se guarda). */
export function newToken(): { token: string; hash: string } {
  const token = randomBytes(32).toString("base64url");
  return { token, hash: hashToken(token) };
}

export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}
