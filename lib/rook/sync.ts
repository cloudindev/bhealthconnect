import "server-only";
import { db } from "@/lib/db";
import { tzOffset } from "@/lib/timezones";
import { setTimeZone } from "./client";

/** Envía la zona horaria del perfil a ROOK (en segundo plano). Nunca lanza. */
export async function syncRookTimeZone(profileId: string): Promise<void> {
  try {
    const p = await db.profile.findUnique({ where: { id: profileId }, select: { rookUserId: true, timeZone: true } });
    if (!p) return;
    await setTimeZone(p.rookUserId, p.timeZone, tzOffset(p.timeZone));
    await db.profile.update({ where: { id: profileId }, data: { rookTimeZoneSetAt: new Date() } });
  } catch (e) {
    console.warn("[rook] setTimeZone falló:", e instanceof Error ? e.message : "error");
  }
}
