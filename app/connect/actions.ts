"use server";

import { redirect } from "next/navigation";
import type { Profile } from "@prisma/client";
import { assertUser } from "@/lib/auth/guards";
import { recordConsent, profileHasScope, isScope, type ConsentScope } from "@/lib/consent";
import { safeReturnTo, setReturnTo } from "@/lib/connect-session";
import { startAppBinding, startAuthorization } from "@/lib/connections";
import { openInvite, resolveInviteToken } from "@/lib/invites";
import { clientIp, rateLimit } from "@/lib/ratelimit";
import { RookError } from "@/lib/rook/http";

/** El actor es el usuario con sesión o, en el flujo por email, el dueño de la invitación. */
async function resolveActor(token: unknown): Promise<Profile> {
  if (typeof token === "string" && token) {
    const rl = await rateLimit("connect", await clientIp(), 60, "10 m");
    if (!rl.success) throw new Error("Demasiadas peticiones");
    const r = await resolveInviteToken(token);
    if (!r.ok) throw new Error("Invitación no válida o caducada");
    return openInvite(r.invite);
  }
  return assertUser();
}

function connectErrorMessage(e: unknown): string {
  if (e instanceof RookError && e.status === 403) return "El proveedor rechazó la redirección. Inténtalo desde la web publicada.";
  if (e instanceof RookError) return "No hemos podido contactar con el servicio de conexión. Inténtalo en unos minutos.";
  return e instanceof Error ? e.message : "Error inesperado";
}

export type ConnectState = { error?: string };

/** Fuentes API: redirige al OAuth del fabricante vía ROOK (navegación completa, nunca un WebView). */
export async function startConnectAction(_prev: ConnectState, form: FormData): Promise<ConnectState> {
  const source = String(form.get("source") ?? "");
  const token = form.get("token");
  const returnTo = safeReturnTo(form.get("returnTo"));
  let target: string;
  try {
    const actor = await resolveActor(token);
    if (!(await profileHasScope(actor.id, "wearable_data"))) return { error: "Necesitamos tu consentimiento para conectar wearables." };
    const res = await startAuthorization(actor, source);
    if (res.kind === "app") return { error: "Esta fuente se conecta con la app ROOK." };
    await setReturnTo(returnTo);
    target = res.kind === "redirect" ? res.url : `${returnTo}${returnTo.includes("?") ? "&" : "?"}connected=${encodeURIComponent(source)}`;
  } catch (e) {
    return { error: connectErrorMessage(e) };
  }
  redirect(target);
}

export type BindingState = { qr?: string; link?: string | null; error?: string };

/** Apple Health / Health Connect: binding de la ROOK App (QR en escritorio, botón en móvil). */
export async function startBindingAction(source: string, token?: string): Promise<BindingState> {
  try {
    const actor = await resolveActor(token);
    if (!(await profileHasScope(actor.id, "wearable_data"))) return { error: "Necesitamos tu consentimiento para conectar wearables." };
    const b = await startAppBinding(actor, source);
    return { qr: b.qr_code, link: b.universal_link ?? null };
  } catch (e) {
    return { error: connectErrorMessage(e) };
  }
}

/** Consentimiento en el flujo por invitación (sin sesión, por token). */
export async function inviteConsentAction(_prev: { error?: string }, form: FormData): Promise<{ error?: string }> {
  const token = String(form.get("token") ?? "");
  let actor: Profile;
  try {
    actor = await resolveActor(token);
  } catch (e) {
    return { error: connectErrorMessage(e) };
  }
  const scopes = form.getAll("scope").filter(isScope) as ConsentScope[];
  if (!scopes.includes("wearable_data")) return { error: "Para conectar tus dispositivos necesitamos el consentimiento de tratamiento de datos de wearables." };
  await recordConsent(actor.id, scopes);
  redirect(`/connect/${token}?step=wearables`);
}
