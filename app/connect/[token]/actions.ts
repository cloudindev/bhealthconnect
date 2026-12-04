"use server";

import { appUrl } from "@/lib/env";
import { resolveInviteToken } from "@/lib/invites";
import { clientIp, rateLimit } from "@/lib/ratelimit";
import { createClient } from "@/lib/supabase/server";

export type AccessState = { ok?: boolean; message?: string; error?: string };

/** Al final del flujo por invitación: email para crear contraseña o para entrar con enlace mágico. */
export async function inviteAccessAction(_prev: AccessState, form: FormData): Promise<AccessState> {
  const rl = await rateLimit("invite-access", await clientIp(), 5, "10 m");
  if (!rl.success) return { error: "Demasiados intentos. Espera unos minutos." };
  const r = await resolveInviteToken(String(form.get("token") ?? ""));
  if (!r.ok) return { error: "La invitación no es válida o ha caducado." };
  const supabase = await createClient();
  const kind = form.get("kind");
  if (kind === "password") {
    const { error } = await supabase.auth.resetPasswordForEmail(r.invite.email, { redirectTo: appUrl("/auth/callback?next=/restablecer") });
    if (error) return { error: "No hemos podido enviar el email. Inténtalo más tarde." };
    return { ok: true, message: `Te hemos enviado un email a ${r.invite.email} para crear tu contraseña.` };
  }
  const { error } = await supabase.auth.signInWithOtp({ email: r.invite.email, options: { shouldCreateUser: false, emailRedirectTo: appUrl("/auth/callback?next=/app") } });
  if (error) return { error: "No hemos podido enviar el email. Inténtalo más tarde." };
  return { ok: true, message: `Te hemos enviado un enlace de acceso a ${r.invite.email}.` };
}
