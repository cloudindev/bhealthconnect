import "server-only";
import { randomUUID } from "node:crypto";
import type { BiowDevice, Profile } from "@prisma/client";
import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { createAdminClient } from "@/lib/supabase/server";
import { sendEmail } from "@/lib/email/send";
import { appUrl } from "@/lib/env";
import BiowLinkedEmail from "@/emails/biow-linked";
import BiowReviewedEmail from "@/emails/biow-reviewed";
import { validateProof, validateSerial } from "./serial";

export const PROOF_BUCKET = "biow-proofs";

export class BiowError extends Error {}

const EXT: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/heic": "heic", "application/pdf": "pdf" };

/** Sube la prueba de compra al bucket privado: <profileId>/<deviceId>/<uuid>.<ext> */
async function uploadProof(profileId: string, deviceId: string, file: File): Promise<string> {
  const err = validateProof(file);
  if (err) throw new BiowError(err);
  const path = `${profileId}/${deviceId}/${randomUUID()}.${EXT[file.type] ?? "bin"}`;
  const { error } = await createAdminClient().storage.from(PROOF_BUCKET).upload(path, file, { contentType: file.type, upsert: false });
  if (error) throw new BiowError("No hemos podido subir el archivo. Inténtalo de nuevo.");
  return path;
}

async function removeProof(path: string | null) {
  if (path) await createAdminClient().storage.from(PROOF_BUCKET).remove([path]);
}

/** URL firmada de corta duración para ver la prueba (dueño o admin). */
export async function proofSignedUrl(path: string, seconds = 300): Promise<string | null> {
  const { data } = await createAdminClient().storage.from(PROOF_BUCKET).createSignedUrl(path, seconds);
  return data?.signedUrl ?? null;
}

export type LinkInput = { serial: string; model?: string | null; nickname?: string | null; purchasedAt?: Date | null; proof?: File | null };

/**
 * Vincula un biow a la cuenta. Unicidad por número de serie:
 * - libre → se crea en PENDING_VERIFICATION
 * - desvinculado (UNLINKED) → se reasigna a esta cuenta
 * - activo en otra cuenta → error y queda registrado para revisión (duplicado)
 */
export async function linkBiow(profile: Pick<Profile, "id">, input: LinkInput): Promise<BiowDevice> {
  const v = validateSerial(input.serial);
  if (!v.ok) throw new BiowError(v.error);
  const existing = await db.biowDevice.findUnique({ where: { serialNumber: v.serial } });

  if (existing && existing.status !== "UNLINKED") {
    if (existing.profileId === profile.id) throw new BiowError("Este biow ya está vinculado a tu cuenta.");
    await db.auditLog.create({ data: { actorId: profile.id, action: "biow.duplicate_attempt", target: existing.id, meta: { serial: v.serial } } });
    throw new BiowError("Este número de serie ya está registrado en otra cuenta. Si es tuyo, escríbenos a soporte y lo revisamos.");
  }

  const data = {
    profileId: profile.id,
    model: input.model?.trim() || null,
    nickname: input.nickname?.trim() || null,
    purchasedAt: input.purchasedAt ?? null,
    status: "PENDING_VERIFICATION" as const,
    linkedAt: new Date(),
    verifiedAt: null,
    verifiedById: null,
    rejectReason: null,
  };
  let device: BiowDevice;
  try {
    device = existing
      ? await db.biowDevice.update({ where: { id: existing.id }, data: { ...data, proofUrl: null } })
      : await db.biowDevice.create({ data: { ...data, serialNumber: v.serial } });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") throw new BiowError("Este número de serie ya está registrado.");
    throw e;
  }
  if (existing?.proofUrl) await removeProof(existing.proofUrl);
  if (input.proof && input.proof.size) {
    const path = await uploadProof(profile.id, device.id, input.proof);
    device = await db.biowDevice.update({ where: { id: device.id }, data: { proofUrl: path } });
  }
  await db.auditLog.create({ data: { actorId: profile.id, action: existing ? "biow.relinked" : "biow.linked", target: device.id, meta: { serial: v.serial } } });
  return device;
}

async function owned(profileId: string, id: string) {
  const d = await db.biowDevice.findUnique({ where: { id } });
  if (!d || d.profileId !== profileId || d.status === "UNLINKED") throw new BiowError("Dispositivo no encontrado");
  return d;
}

export async function updateBiow(profile: Pick<Profile, "id">, id: string, input: Omit<LinkInput, "serial">): Promise<BiowDevice> {
  const d = await owned(profile.id, id);
  let proofUrl = d.proofUrl;
  if (input.proof && input.proof.size) {
    proofUrl = await uploadProof(profile.id, d.id, input.proof);
    await removeProof(d.proofUrl);
  }
  // Cambiar la prueba de un equipo rechazado lo devuelve a revisión
  const status = d.status === "REJECTED" && proofUrl !== d.proofUrl ? "PENDING_VERIFICATION" : d.status;
  return db.biowDevice.update({
    where: { id },
    data: { model: input.model?.trim() || null, nickname: input.nickname?.trim() || null, purchasedAt: input.purchasedAt ?? null, proofUrl, status },
  });
}

export async function unlinkBiow(profile: Pick<Profile, "id">, id: string) {
  const d = await owned(profile.id, id);
  await removeProof(d.proofUrl);
  await db.biowDevice.update({ where: { id }, data: { status: "UNLINKED", proofUrl: null } });
  await db.auditLog.create({ data: { actorId: profile.id, action: "biow.unlinked", target: id, meta: { serial: d.serialNumber } } });
}

export async function listBiow(profileId: string) {
  return db.biowDevice.findMany({ where: { profileId, status: { not: "UNLINKED" } }, orderBy: { linkedAt: "asc" } });
}

/** Admin: verificar o rechazar (con motivo). */
export async function reviewBiow(adminId: string, id: string, decision: "verify" | "reject", reason?: string) {
  const d = await db.biowDevice.findUniqueOrThrow({ where: { id } });
  if (d.status === "UNLINKED") throw new BiowError("El dispositivo está desvinculado");
  const updated = await db.biowDevice.update({
    where: { id },
    data:
      decision === "verify"
        ? { status: "ACTIVE", verifiedAt: new Date(), verifiedById: adminId, rejectReason: null }
        : { status: "REJECTED", verifiedAt: null, verifiedById: adminId, rejectReason: reason?.slice(0, 300) || "Prueba de compra no válida" },
  });
  await db.auditLog.create({ data: { actorId: adminId, action: decision === "verify" ? "biow.verified" : "biow.rejected", target: id, meta: { serial: d.serialNumber, reason } } });
  return updated;
}

/** Emails de "biow vinculado" y "biow verificado/rechazado". Nunca lanzan. */
export async function notifyBiowLinked(device: Pick<BiowDevice, "profileId" | "serialNumber" | "proofUrl">) {
  try {
    const p = await db.profile.findUnique({ where: { id: device.profileId }, select: { email: true } });
    if (!p) return;
    await sendEmail({
      to: p.email,
      subject: "Tu biow está vinculado",
      react: BiowLinkedEmail({ serial: device.serialNumber, url: appUrl("/app/dispositivos"), hasProof: Boolean(device.proofUrl) }),
      tags: [{ name: "type", value: "biow_linked" }],
    });
  } catch (e) {
    console.warn("[biow] email vinculado falló", e instanceof Error ? e.message : "error");
  }
}

export async function notifyBiowReviewed(device: Pick<BiowDevice, "profileId" | "serialNumber" | "status" | "rejectReason">) {
  try {
    const p = await db.profile.findUnique({ where: { id: device.profileId }, select: { email: true } });
    if (!p) return;
    const verified = device.status === "ACTIVE";
    await sendEmail({
      to: p.email,
      subject: verified ? "Tu biow está verificado" : "No hemos podido verificar tu biow",
      react: BiowReviewedEmail({ serial: device.serialNumber, verified, reason: device.rejectReason, url: appUrl("/app/dispositivos") }),
      tags: [{ name: "type", value: verified ? "biow_verified" : "biow_rejected" }],
    });
  } catch (e) {
    console.warn("[biow] email revisión falló", e instanceof Error ? e.message : "error");
  }
}
