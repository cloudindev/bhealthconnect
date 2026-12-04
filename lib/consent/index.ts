import "server-only";
import { headers } from "next/headers";
import { db } from "@/lib/db";
import { LEGAL } from "@/lib/legal";
import { currentConsent, hasScope, type ConsentScope } from "./scopes";

export * from "./scopes";

/**
 * Registra un nuevo consentimiento (versión, IP y user agent) y retira el anterior.
 * Cada cambio crea un registro nuevo: el histórico queda como prueba.
 */
export async function recordConsent(profileId: string, scopes: ConsentScope[]) {
  const h = await headers();
  const ip = (h.get("x-forwarded-for")?.split(",")[0] ?? h.get("x-real-ip") ?? "").trim() || null;
  const userAgent = h.get("user-agent")?.slice(0, 400) ?? null;
  return db.$transaction(async (tx) => {
    await tx.consent.updateMany({ where: { profileId, withdrawnAt: null }, data: { withdrawnAt: new Date() } });
    const consent = await tx.consent.create({ data: { profileId, version: LEGAL.consentVersion, scopes, ip, userAgent } });
    await tx.auditLog.create({ data: { actorId: profileId, action: "consent.recorded", target: consent.id, meta: { scopes, version: LEGAL.consentVersion } } });
    return consent;
  });
}

export async function getConsents(profileId: string) {
  return db.consent.findMany({ where: { profileId }, orderBy: { acceptedAt: "desc" } });
}

export async function profileHasScope(profileId: string, scope: ConsentScope): Promise<boolean> {
  return hasScope(await getConsents(profileId), scope);
}

export async function getCurrentConsent(profileId: string) {
  return currentConsent(await getConsents(profileId));
}
