import "server-only";
import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";
import { headers } from "next/headers";

type Result = { success: boolean; remaining: number; reset: number };
type Window = `${number} ${"s" | "m" | "h"}`;

const memory = new Map<string, number[]>();

function windowMs(w: Window): number {
  const [n, unit] = w.split(" ") as [string, "s" | "m" | "h"];
  return Number(n) * (unit === "s" ? 1000 : unit === "m" ? 60_000 : 3_600_000);
}

/** Limitador en memoria (por instancia). Suficiente como fallback sin Upstash. */
export function memoryLimit(key: string, limit: number, window: Window, now = Date.now()): Result {
  const ms = windowMs(window);
  const hits = (memory.get(key) ?? []).filter((t) => now - t < ms);
  const success = hits.length < limit;
  if (success) hits.push(now);
  memory.set(key, hits);
  if (memory.size > 10_000) memory.clear();
  return { success, remaining: Math.max(0, limit - hits.length), reset: (hits[0] ?? now) + ms };
}

const upstash = new Map<string, Ratelimit>();

/**
 * Rate limit por clave. Usa Upstash si hay credenciales; si no, memoria.
 * `name` agrupa la política (p. ej. "auth", "connect", "webhook").
 */
export async function rateLimit(name: string, id: string, limit: number, window: Window): Promise<Result> {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (url && token) {
    const k = `${name}:${limit}:${window}`;
    let rl = upstash.get(k);
    if (!rl) {
      rl = new Ratelimit({ redis: new Redis({ url, token }), limiter: Ratelimit.slidingWindow(limit, window), prefix: `bhc:${name}` });
      upstash.set(k, rl);
    }
    try {
      const r = await rl.limit(id);
      return { success: r.success, remaining: r.remaining, reset: r.reset };
    } catch {
      // Si Upstash falla, no bloqueamos el servicio: caemos a memoria.
    }
  }
  return memoryLimit(`${name}:${id}`, limit, window);
}

export async function clientIp(): Promise<string> {
  const h = await headers();
  return (h.get("x-forwarded-for")?.split(",")[0] ?? h.get("x-real-ip") ?? "unknown").trim();
}
