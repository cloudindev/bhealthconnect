import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import type { Profile } from "@prisma/client";
import { db } from "@/lib/db";
import { createClient } from "@/lib/supabase/server";

export class AuthError extends Error {
  constructor(
    message: string,
    public status: 401 | 403 = 401,
  ) {
    super(message);
  }
}

function adminEmailList(): string[] {
  return (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

/** Decide el rol que corresponde a un email según ADMIN_EMAILS (puro, testeable). */
export function roleForEmail(email: string, adminEmails: string[]): "ADMIN" | "USER" {
  return adminEmails.includes(email.trim().toLowerCase()) ? "ADMIN" : "USER";
}

/**
 * Perfil del usuario de la sesión actual (o null). Cacheado por request.
 * - Crea el perfil si el trigger aún no lo hizo (carrera improbable).
 * - Promueve a ADMIN si el email está en ADMIN_EMAILS.
 */
export const getCurrentProfile = cache(async (): Promise<Profile | null> => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user?.email) return null;

  let profile = await db.profile.findUnique({ where: { id: user.id } });
  if (!profile) {
    profile = await db.profile.upsert({
      where: { id: user.id },
      update: {},
      create: { id: user.id, email: user.email.toLowerCase(), fullName: (user.user_metadata?.full_name as string) || null },
    });
  }
  if (profile.role === "USER" && roleForEmail(profile.email, adminEmailList()) === "ADMIN") {
    profile = await db.profile.update({ where: { id: profile.id }, data: { role: "ADMIN" } });
    await db.auditLog.create({ data: { actorId: profile.id, action: "role.auto_admin", target: profile.id } });
  }
  return profile;
});

/** Para Server Components y páginas: redirige a /entrar si no hay sesión válida. */
export async function requireUser(opts: { next?: string } = {}): Promise<Profile> {
  const profile = await getCurrentProfile();
  if (!profile) redirect(`/entrar${opts.next ? `?next=${encodeURIComponent(opts.next)}` : ""}`);
  if (profile.deletedAt || profile.disabledAt) redirect("/entrar?error=disabled");
  return profile;
}

export async function requireAdmin(): Promise<Profile> {
  const profile = await requireUser({ next: "/admin" });
  if (profile.role !== "ADMIN") redirect("/app");
  return profile;
}

/** Para Server Actions y Route Handlers: lanza AuthError en lugar de redirigir. */
export async function assertUser(): Promise<Profile> {
  const profile = await getCurrentProfile();
  if (!profile || profile.deletedAt || profile.disabledAt) throw new AuthError("No autenticado", 401);
  return profile;
}

export async function assertAdmin(): Promise<Profile> {
  const profile = await assertUser();
  if (profile.role !== "ADMIN") throw new AuthError("Solo administradores", 403);
  return profile;
}

/**
 * Comprobación explícita de propiedad: el recurso debe pertenecer al usuario
 * (o el actor es admin y `allowAdmin`). Puro y testeable.
 */
export function canAccess(actor: Pick<Profile, "id" | "role">, ownerId: string | null | undefined, allowAdmin = false): boolean {
  if (!ownerId) return false;
  if (actor.id === ownerId) return true;
  return allowAdmin && actor.role === "ADMIN";
}

export function assertOwnership(actor: Pick<Profile, "id" | "role">, ownerId: string | null | undefined, allowAdmin = false): void {
  if (!canAccess(actor, ownerId, allowAdmin)) throw new AuthError("Sin permiso sobre este recurso", 403);
}
