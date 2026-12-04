"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { deleteAccount, revokeAllSources } from "@/lib/account/delete";
import { assertUser } from "@/lib/auth/guards";
import { getCurrentConsent, isScope, recordConsent, type ConsentScope } from "@/lib/consent";
import { db } from "@/lib/db";
import { rateLimit } from "@/lib/ratelimit";
import { createClient } from "@/lib/supabase/server";

export type PrivacyResult = { ok: boolean; error?: string; message?: string };

/** Activa o retira un ámbito de consentimiento (queda una nueva versión registrada). */
export async function setConsentScopeAction(scope: string, enabled: boolean): Promise<PrivacyResult> {
  const profile = await assertUser();
  if (!isScope(scope)) return { ok: false, error: "Ámbito no válido" };
  const current = (await getCurrentConsent(profile.id))?.scopes.filter(isScope) ?? [];
  const next = enabled ? [...new Set<ConsentScope>([...current, scope])] : current.filter((s) => s !== scope);
  await recordConsent(profile.id, next);
  let message = enabled ? "Consentimiento activado" : "Consentimiento retirado";
  if (!enabled && scope === "wearable_data") {
    // Sin este consentimiento no podemos recibir datos: revocamos todas las fuentes en ROOK
    const r = await revokeAllSources(profile);
    await db.connection.updateMany({ where: { profileId: profile.id }, data: { status: "DISCONNECTED", isPrimary: false } });
    await db.auditLog.create({ data: { actorId: profile.id, action: "consent.wearable_withdrawn", target: profile.id, meta: r } });
    message = "Consentimiento retirado. Hemos desconectado tus wearables; tus datos anteriores siguen disponibles hasta que elimines la cuenta.";
  }
  revalidatePath("/app", "layout");
  return { ok: true, message };
}

export async function deleteAccountAction(confirm: string): Promise<PrivacyResult> {
  const profile = await assertUser();
  if (confirm.trim().toUpperCase() !== "ELIMINAR") return { ok: false, error: "Escribe ELIMINAR para confirmar" };
  if (!(await rateLimit("delete-account", profile.id, 3, "1 h")).success) return { ok: false, error: "Demasiados intentos" };
  try {
    await deleteAccount(profile.id, profile.id, "user");
  } catch {
    return { ok: false, error: "No hemos podido eliminar la cuenta. Inténtalo de nuevo o escríbenos a soporte." };
  }
  await (await createClient()).auth.signOut().catch(() => null);
  redirect("/?cuenta=eliminada");
}
