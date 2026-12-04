import "server-only";
import type { Invite, Profile } from "@prisma/client";
import { z } from "zod";
import { hashToken, newToken } from "@/lib/crypto";
import { db } from "@/lib/db";
import { sendEmail } from "@/lib/email/send";
import { appUrl } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/server";
import InviteEmail from "@/emails/invite";

export const inviteInput = z.object({
  email: z.string().trim().toLowerCase().email(),
  name: z.string().trim().max(120).optional().transform((v) => v || undefined),
});
export type InviteInput = z.infer<typeof inviteInput>;

function ttlDays(): number {
  const n = Number(process.env.INVITE_TOKEN_TTL_DAYS ?? 30);
  return Number.isFinite(n) && n > 0 ? n : 30;
}

/** Estado efectivo (una invitación pendiente pasa a EXPIRED al caducar). */
export function effectiveStatus(invite: Pick<Invite, "status" | "expiresAt">, now = new Date()): Invite["status"] {
  if ((invite.status === "PENDING" || invite.status === "OPENED") && invite.expiresAt <= now) return "EXPIRED";
  return invite.status;
}

/** Parsea un CSV `email,name` (con o sin cabecera). Devuelve filas válidas y errores por línea. */
export function parseInviteCsv(csv: string): { rows: InviteInput[]; errors: { line: number; value: string; error: string }[] } {
  const rows: InviteInput[] = [];
  const errors: { line: number; value: string; error: string }[] = [];
  const seen = new Set<string>();
  csv
    .split(/\r?\n/)
    .map((l) => l.trim())
    .forEach((line, idx) => {
      if (!line) return;
      const [rawEmail, ...rest] = line.split(/[,;]/);
      const email = (rawEmail ?? "").replace(/^"|"$/g, "").trim();
      if (idx === 0 && email.toLowerCase() === "email") return; // cabecera
      const parsed = inviteInput.safeParse({ email, name: rest.join(",").replace(/^"|"$/g, "").trim() });
      if (!parsed.success) return errors.push({ line: idx + 1, value: line.slice(0, 120), error: "Email no válido" });
      if (seen.has(parsed.data.email)) return errors.push({ line: idx + 1, value: line.slice(0, 120), error: "Duplicado en el fichero" });
      seen.add(parsed.data.email);
      rows.push(parsed.data);
    });
  return { rows, errors };
}

async function deliver(invite: Invite, token: string, name?: string | null) {
  const url = appUrl(`/connect/${token}`);
  return sendEmail({
    to: invite.email,
    subject: "Conecta tu reloj con biow",
    react: InviteEmail({ name: name ?? undefined, url, appUrl: `${url}?method=app`, expiresAt: invite.expiresAt }),
    tags: [{ name: "type", value: "invite" }],
  });
}

/**
 * Crea una invitación y envía el email. Si ya hay una pendiente para el email, la
 * reenvía con un token nuevo (el anterior deja de valer: solo guardamos el hash).
 */
export async function createInvite(input: InviteInput, createdById: string | null): Promise<{ invite: Invite; token: string; reused: boolean }> {
  const existing = await db.invite.findFirst({ where: { email: input.email, status: { in: ["PENDING", "OPENED"] }, expiresAt: { gt: new Date() } } });
  if (existing) {
    const r = await resendInvite(existing.id, createdById);
    return { ...r, reused: true };
  }
  const profile = await db.profile.findUnique({ where: { email: input.email }, select: { id: true } });
  const { token, hash } = newToken();
  const invite = await db.invite.create({
    data: {
      email: input.email,
      name: input.name ?? null,
      profileId: profile?.id ?? null,
      tokenHash: hash,
      expiresAt: new Date(Date.now() + ttlDays() * 86_400_000),
      createdById,
    },
  });
  await deliver(invite, token, input.name);
  await db.auditLog.create({ data: { actorId: createdById, action: "invite.created", target: invite.id, meta: { email: invite.email } } });
  return { invite, token, reused: false };
}

export async function resendInvite(id: string, actorId: string | null): Promise<{ invite: Invite; token: string }> {
  const current = await db.invite.findUniqueOrThrow({ where: { id } });
  if (current.status === "REVOKED") throw new Error("La invitación está revocada");
  const { token, hash } = newToken();
  const invite = await db.invite.update({
    where: { id },
    data: {
      tokenHash: hash,
      sentCount: { increment: 1 },
      lastSentAt: new Date(),
      expiresAt: new Date(Date.now() + ttlDays() * 86_400_000),
      status: current.status === "EXPIRED" ? "PENDING" : current.status,
    },
  });
  await deliver(invite, token, invite.name);
  await db.auditLog.create({ data: { actorId, action: "invite.resent", target: id } });
  return { invite, token };
}

export async function revokeInvite(id: string, actorId: string | null) {
  await db.invite.update({ where: { id }, data: { status: "REVOKED", revokedAt: new Date() } });
  await db.auditLog.create({ data: { actorId, action: "invite.revoked", target: id } });
}

export type ResolvedInvite = { ok: true; invite: Invite } | { ok: false; reason: "not_found" | "expired" | "revoked" };

/** Valida un token en claro. Reutilizable hasta `expiresAt` (para añadir más dispositivos). */
export async function resolveInviteToken(token: string): Promise<ResolvedInvite> {
  if (!/^[A-Za-z0-9_-]{40,50}$/.test(token)) return { ok: false, reason: "not_found" };
  const invite = await db.invite.findUnique({ where: { tokenHash: hashToken(token) } });
  if (!invite) return { ok: false, reason: "not_found" };
  if (invite.status === "REVOKED") return { ok: false, reason: "revoked" };
  if (effectiveStatus(invite) === "EXPIRED") {
    if (invite.status !== "EXPIRED") await db.invite.update({ where: { id: invite.id }, data: { status: "EXPIRED" } });
    return { ok: false, reason: "expired" };
  }
  return { ok: true, invite };
}

/**
 * Garantiza que existe la cuenta del invitado (sin contraseña ni email de Supabase)
 * y la enlaza a la invitación. Marca la invitación como abierta.
 */
export async function openInvite(invite: Invite): Promise<Profile> {
  let profile = invite.profileId ? await db.profile.findUnique({ where: { id: invite.profileId } }) : null;
  profile ??= await db.profile.findUnique({ where: { email: invite.email } });
  if (!profile) {
    const admin = createAdminClient();
    const { data, error } = await admin.auth.admin.createUser({
      email: invite.email,
      email_confirm: true, // el email ya está verificado: ha abierto el enlace recibido en él
      user_metadata: { full_name: invite.name ?? "", invited: true },
    });
    if (error || !data.user) throw new Error("No se pudo crear la cuenta del invitado");
    profile = await db.profile.upsert({
      where: { id: data.user.id },
      update: { fullName: invite.name ?? undefined },
      create: { id: data.user.id, email: invite.email, fullName: invite.name ?? null },
    });
    await db.auditLog.create({ data: { actorId: null, action: "invite.account_created", target: profile.id, meta: { inviteId: invite.id } } });
  }
  if (!invite.profileId || invite.status === "PENDING") {
    await db.invite.update({
      where: { id: invite.id },
      data: { profileId: profile.id, status: invite.status === "PENDING" ? "OPENED" : invite.status, openedAt: invite.openedAt ?? new Date() },
    });
  }
  return profile;
}
