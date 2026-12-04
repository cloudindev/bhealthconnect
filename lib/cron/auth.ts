import { timingSafeEqual } from "node:crypto";

/** Vercel Cron envía `Authorization: Bearer ${CRON_SECRET}`. */
export function isCronAuthorized(header: string | null, secret = process.env.CRON_SECRET): boolean {
  if (!secret || !header) return false;
  const a = Buffer.from(header);
  const b = Buffer.from(`Bearer ${secret}`);
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Fecha local (YYYY-MM-DD) en una zona horaria, desplazada `offsetDays`. */
export function localDate(timeZone: string, offsetDays = 0, now = new Date()): string {
  const d = new Date(now.getTime() + offsetDays * 86_400_000);
  try {
    return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
  } catch {
    return d.toISOString().slice(0, 10);
  }
}

/** Ejecuta `fn` sobre `items` con concurrencia limitada y presupuesto de tiempo. */
export async function forEachLimited<T>(items: T[], limit: number, deadline: number, fn: (item: T) => Promise<void>): Promise<{ done: number; timedOut: boolean }> {
  let i = 0;
  let done = 0;
  let timedOut = false;
  const worker = async () => {
    while (i < items.length) {
      if (Date.now() > deadline) {
        timedOut = true;
        return;
      }
      const item = items[i++];
      await fn(item);
      done++;
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return { done, timedOut };
}
