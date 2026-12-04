/** Número de serie del biow: puro y testeable. */

const DEFAULT_REGEX = "^[A-Z0-9]{6,20}$";

export function serialRegex(): RegExp {
  const raw = process.env.BIOW_SERIAL_REGEX || DEFAULT_REGEX;
  try {
    return new RegExp(raw);
  } catch {
    return new RegExp(DEFAULT_REGEX);
  }
}

/** Mayúsculas, sin espacios ni guiones (como suele venir en la etiqueta). */
export function normalizeSerial(input: string): string {
  return input.toUpperCase().replace(/[\s\-_.]/g, "");
}

export function validateSerial(input: string, re = serialRegex()): { ok: true; serial: string } | { ok: false; error: string } {
  const serial = normalizeSerial(input);
  if (!serial) return { ok: false, error: "Introduce el número de serie" };
  if (!re.test(serial)) return { ok: false, error: "El número de serie no tiene un formato válido (revisa la etiqueta del dispositivo)" };
  return { ok: true, serial };
}

export const PROOF_MIME = ["image/jpeg", "image/png", "image/webp", "image/heic", "application/pdf"] as const;
export const PROOF_MAX_BYTES = 10 * 1024 * 1024;

export function validateProof(file: { type: string; size: number }): string | null {
  if (!file.size) return null;
  if (!(PROOF_MIME as readonly string[]).includes(file.type)) return "Sube una foto (JPG, PNG, WEBP, HEIC) o un PDF";
  if (file.size > PROOF_MAX_BYTES) return "El archivo no puede superar 10 MB";
  return null;
}
