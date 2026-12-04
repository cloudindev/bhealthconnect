"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { appUrl } from "@/lib/env";
import { clientIp, rateLimit } from "@/lib/ratelimit";
import { createClient } from "@/lib/supabase/server";
import { safeNext } from "./redirect";

export type AuthState = { ok?: boolean; error?: string; fieldErrors?: Record<string, string>; message?: string };

const email = z.string().trim().toLowerCase().email("Introduce un email válido");
const password = z
  .string()
  .min(8, "Mínimo 8 caracteres")
  .max(72, "Máximo 72 caracteres")
  .regex(/[A-Za-z]/, "Incluye al menos una letra")
  .regex(/[0-9]/, "Incluye al menos un número");

function fieldErrors(err: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const i of err.issues) out[String(i.path[0])] ??= i.message;
  return out;
}

async function limited(name: string, limit = 10, subject?: string): Promise<AuthState | null> {
  const ip = await clientIp();
  const rl = await rateLimit(`auth:${name}`, subject ? `${ip}:${subject}` : ip, limit, "10 m");
  return rl.success ? null : { error: "Demasiados intentos. Espera unos minutos y vuelve a probar." };
}

function translateAuthError(message: string): string {
  const m = message.toLowerCase();
  if (m.includes("invalid login credentials")) return "Email o contraseña incorrectos.";
  if (m.includes("email not confirmed")) return "Confirma tu email antes de entrar. Revisa tu bandeja de entrada.";
  if (m.includes("already registered") || m.includes("already been registered")) return "Ya existe una cuenta con este email. Prueba a entrar.";
  if (m.includes("rate limit")) return "Hemos enviado demasiados emails. Inténtalo en unos minutos.";
  if (m.includes("weak") || m.includes("pwned")) return "Esa contraseña es demasiado débil o ha aparecido en filtraciones. Elige otra.";
  return "No hemos podido completar la operación. Inténtalo de nuevo.";
}

export async function signUpAction(_prev: AuthState, form: FormData): Promise<AuthState> {
  const blocked = await limited("signup", 5);
  if (blocked) return blocked;
  const parsed = z
    .object({ fullName: z.string().trim().min(1, "Indica tu nombre").max(120), email, password, terms: z.literal("on", { message: "Debes aceptar los términos" }) })
    .safeParse(Object.fromEntries(form));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };

  const supabase = await createClient();
  const next = safeNext(form.get("next"), "/app/onboarding");
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      emailRedirectTo: appUrl(`/auth/callback?next=${encodeURIComponent(next)}`),
      data: { full_name: parsed.data.fullName, locale: "es" },
    },
  });
  if (error) return { error: translateAuthError(error.message) };
  // Supabase devuelve un usuario sin identidades si el email ya existe (anti-enumeración)
  if (data.user && data.user.identities?.length === 0) return { error: "Ya existe una cuenta con este email. Prueba a entrar." };
  if (data.session) redirect(next);
  redirect(`/verificar?email=${encodeURIComponent(parsed.data.email)}`);
}

export async function signInAction(_prev: AuthState, form: FormData): Promise<AuthState> {
  // Por IP+email (fuerza bruta sobre una cuenta) y, más laxo, por IP (oficinas/NAT compartidas)
  const blocked = (await limited("signin-ip", 60)) ?? (await limited("signin", 10, String(form.get("email") ?? "").trim().toLowerCase()));
  if (blocked) return blocked;
  const parsed = z.object({ email, password: z.string().min(1, "Introduce tu contraseña") }).safeParse(Object.fromEntries(form));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) return { error: translateAuthError(error.message) };
  redirect(safeNext(form.get("next")));
}

export async function magicLinkAction(_prev: AuthState, form: FormData): Promise<AuthState> {
  const blocked = await limited("magic", 5);
  if (blocked) return blocked;
  const parsed = z.object({ email }).safeParse({ email: form.get("email") });
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };
  const supabase = await createClient();
  const next = safeNext(form.get("next"));
  const { error } = await supabase.auth.signInWithOtp({
    email: parsed.data.email,
    options: { emailRedirectTo: appUrl(`/auth/callback?next=${encodeURIComponent(next)}`), shouldCreateUser: form.get("create") === "1" },
  });
  // Respuesta neutra: no revelamos si el email existe
  if (error && !error.message.toLowerCase().includes("signups not allowed")) return { error: translateAuthError(error.message) };
  return { ok: true, message: `Si existe una cuenta para ${parsed.data.email}, te hemos enviado un enlace para entrar.` };
}

export async function googleAction(form: FormData): Promise<void> {
  const supabase = await createClient();
  const next = safeNext(form.get("next"));
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: appUrl(`/auth/callback?next=${encodeURIComponent(next)}`) },
  });
  if (error || !data.url) redirect("/entrar?error=oauth");
  redirect(data.url);
}

export async function recoverAction(_prev: AuthState, form: FormData): Promise<AuthState> {
  const blocked = await limited("recover", 5);
  if (blocked) return blocked;
  const parsed = z.object({ email }).safeParse({ email: form.get("email") });
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };
  const supabase = await createClient();
  await supabase.auth.resetPasswordForEmail(parsed.data.email, { redirectTo: appUrl("/auth/callback?next=/restablecer") });
  return { ok: true, message: `Si existe una cuenta para ${parsed.data.email}, recibirás un enlace para crear una contraseña nueva.` };
}

export async function updatePasswordAction(_prev: AuthState, form: FormData): Promise<AuthState> {
  const parsed = z
    .object({ password, confirm: z.string() })
    .refine((v) => v.password === v.confirm, { message: "Las contraseñas no coinciden", path: ["confirm"] })
    .safeParse(Object.fromEntries(form));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };
  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) return { error: translateAuthError(error.message) };
  redirect(safeNext(form.get("next"), "/app"));
}

export async function resendVerificationAction(_prev: AuthState, form: FormData): Promise<AuthState> {
  const blocked = await limited("resend", 3);
  if (blocked) return blocked;
  const parsed = z.object({ email }).safeParse({ email: form.get("email") });
  if (!parsed.success) return { error: "Email no válido" };
  const supabase = await createClient();
  const { error } = await supabase.auth.resend({ type: "signup", email: parsed.data.email, options: { emailRedirectTo: appUrl("/auth/callback?next=/app/onboarding") } });
  if (error) return { error: translateAuthError(error.message) };
  return { ok: true, message: "Te hemos reenviado el email de verificación." };
}

export async function signOutAction(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}
