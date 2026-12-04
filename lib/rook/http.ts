import type { z } from "zod";
import { rookConfig } from "./config";

export class RookError extends Error {
  constructor(
    message: string,
    public status: number,
    public body?: unknown,
  ) {
    super(message);
    this.name = "RookError";
  }
  /** 422: usuario desconocido, fecha fuera de rango o mal formada. No se reintenta. */
  get unprocessable() {
    return this.status === 422;
  }
}

/** Solo se reintentan 429, 5xx y errores de red (status 0). Nunca 4xx de negocio (p. ej. 422). */
export function shouldRetry(status: number): boolean {
  return status === 0 || status === 429 || (status >= 500 && status <= 599);
}

/** Backoff exponencial con jitter, respetando Retry-After si llega (ms). */
export function backoffMs(attempt: number, retryAfterSeconds?: number | null, random = Math.random): number {
  if (retryAfterSeconds && retryAfterSeconds > 0) return Math.min(retryAfterSeconds * 1000, 30_000);
  const base = 400 * 2 ** attempt;
  return Math.min(base + Math.floor(random() * base * 0.5), 10_000);
}

type Options<T> = {
  method?: "GET" | "POST";
  query?: Record<string, string | undefined>;
  body?: unknown;
  schema?: z.ZodType<T>;
  retries?: number;
  timeoutMs?: number;
  sleep?: (ms: number) => Promise<void>;
  fetchImpl?: typeof fetch;
};

export type RookResult<T> = { status: number; data: T | null };

const defaultSleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/** Llamada HTTP a ROOK con Basic Auth, cabeceras exactas, timeout y reintentos. */
export async function rookFetch<T = unknown>(path: string, opts: Options<T> = {}): Promise<RookResult<T>> {
  const cfg = rookConfig();
  if (!cfg.clientUuid || !cfg.secretKey) throw new RookError("Faltan credenciales de ROOK", 0);
  const url = new URL(path, cfg.baseUrl);
  for (const [k, v] of Object.entries(opts.query ?? {})) if (v !== undefined) url.searchParams.set(k, v);

  const auth = Buffer.from(`${cfg.clientUuid}:${cfg.secretKey}`).toString("base64");
  const retries = opts.retries ?? 3;
  const sleep = opts.sleep ?? defaultSleep;
  const doFetch = opts.fetchImpl ?? fetch;

  for (let attempt = 0; ; attempt++) {
    let status = 0;
    let retryAfter: number | null = null;
    let parsedBody: unknown = undefined;
    try {
      const res = await doFetch(url, {
        method: opts.method ?? "GET",
        headers: {
          Authorization: `Basic ${auth}`,
          "User-Agent": "biow-health-connect/1.0",
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
        signal: AbortSignal.timeout(opts.timeoutMs ?? 15_000),
        cache: "no-store",
      });
      status = res.status;
      retryAfter = Number(res.headers.get("retry-after")) || null;
      if (status === 204) return { status, data: null };
      const text = await res.text();
      try {
        parsedBody = text ? JSON.parse(text) : null;
      } catch {
        parsedBody = undefined; // HTML (p. ej. 403 del WAF) u otra respuesta no JSON
      }
      if (res.ok) {
        if (parsedBody === undefined) throw new RookError("Respuesta de ROOK no es JSON", status);
        const data = opts.schema ? opts.schema.parse(parsedBody) : (parsedBody as T);
        return { status, data };
      }
    } catch (e) {
      if (e instanceof RookError) throw e;
      if (e instanceof Error && e.name === "ZodError") throw new RookError("Respuesta de ROOK con formato inesperado", status, String(e));
      status = 0; // red / timeout
    }

    if (!shouldRetry(status) || attempt >= retries) {
      const hint = status === 403 ? " (403 del cortafuegos de ROOK: ¿redirect_url pública y https?)" : "";
      throw new RookError(`ROOK ${opts.method ?? "GET"} ${url.pathname} → ${status}${hint}`, status, parsedBody);
    }
    await sleep(backoffMs(attempt, retryAfter));
  }
}
