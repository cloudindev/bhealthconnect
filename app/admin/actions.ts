"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { deleteAccount } from "@/lib/account/delete";
import { assertAdmin } from "@/lib/auth/guards";
import { db } from "@/lib/db";
import { reprocessUser } from "@/lib/ingest/bulk";
import { importHistory } from "@/lib/ingest/history";
import { processDataPayload, processNotificationPayload } from "@/lib/ingest/process";
import { sendReconnectEmail } from "@/lib/notify/reconnect";
import { createAdminClient } from "@/lib/supabase/server";

export type AdminResult = { ok: boolean; error?: string; message?: string };
const uuid = z.string().uuid();
const cuid = z.string().min(1).max(40);

export async function setRoleAction(userId: string, role: "ADMIN" | "USER"): Promise<AdminResult> {
  const admin = await assertAdmin();
  if (!uuid.safeParse(userId).success || !["ADMIN", "USER"].includes(role)) return { ok: false, error: "Datos no válidos" };
  if (userId === admin.id) return { ok: false, error: "No puedes cambiar tu propio rol" };
  await db.profile.update({ where: { id: userId }, data: { role } });
  await db.auditLog.create({ data: { actorId: admin.id, action: "admin.role_changed", target: userId, meta: { role } } });
  revalidatePath(`/admin/usuarios/${userId}`);
  return { ok: true, message: role === "ADMIN" ? "Ahora es administrador" : "Ahora es usuario" };
}

/** Desactivar: bloquea el login en Supabase (ban) y marca disabledAt. Los webhooks siguen guardándose. */
export async function setDisabledAction(userId: string, disabled: boolean): Promise<AdminResult> {
  const admin = await assertAdmin();
  if (!uuid.safeParse(userId).success) return { ok: false, error: "Datos no válidos" };
  if (userId === admin.id) return { ok: false, error: "No puedes desactivarte a ti mismo" };
  const { error } = await createAdminClient().auth.admin.updateUserById(userId, { ban_duration: disabled ? "876000h" : "none" });
  if (error) return { ok: false, error: "No se pudo actualizar en Supabase Auth" };
  await db.profile.update({ where: { id: userId }, data: { disabledAt: disabled ? new Date() : null } });
  await db.auditLog.create({ data: { actorId: admin.id, action: disabled ? "admin.user_disabled" : "admin.user_enabled", target: userId } });
  revalidatePath(`/admin/usuarios/${userId}`);
  return { ok: true, message: disabled ? "Cuenta desactivada" : "Cuenta reactivada" };
}

export async function adminDeleteAccountAction(userId: string, confirmEmail: string): Promise<AdminResult> {
  const admin = await assertAdmin();
  if (!uuid.safeParse(userId).success) return { ok: false, error: "Datos no válidos" };
  if (userId === admin.id) return { ok: false, error: "Elimina tu propia cuenta desde Privacidad" };
  const p = await db.profile.findUnique({ where: { id: userId }, select: { email: true } });
  if (!p || p.email !== confirmEmail.trim().toLowerCase()) return { ok: false, error: "El email no coincide" };
  try {
    await deleteAccount(userId, admin.id, "admin");
  } catch {
    return { ok: false, error: "No se pudo eliminar la cuenta" };
  }
  revalidatePath("/admin/usuarios");
  return { ok: true, message: "Cuenta eliminada" };
}

export async function sendReconnectAction(incidentId: string): Promise<AdminResult> {
  const admin = await assertAdmin();
  if (!cuid.safeParse(incidentId).success) return { ok: false, error: "Datos no válidos" };
  const r = await sendReconnectEmail(incidentId, { force: true });
  await db.auditLog.create({ data: { actorId: admin.id, action: "admin.reconnect_email", target: incidentId, meta: { result: r } } });
  revalidatePath("/admin/incidencias");
  return r === "sent" ? { ok: true, message: "Email de reconexión enviado" } : { ok: false, error: "No se pudo enviar (sin fuente, cuenta inactiva o email fallido)" };
}

export async function resolveIncidentAction(incidentId: string): Promise<AdminResult> {
  const admin = await assertAdmin();
  if (!cuid.safeParse(incidentId).success) return { ok: false, error: "Datos no válidos" };
  await db.incident.update({ where: { id: incidentId }, data: { resolvedAt: new Date() } });
  await db.auditLog.create({ data: { actorId: admin.id, action: "admin.incident_resolved", target: incidentId } });
  revalidatePath("/admin/incidencias");
  return { ok: true, message: "Incidencia resuelta" };
}

export async function reprocessRawAction(rawId: string): Promise<AdminResult> {
  const admin = await assertAdmin();
  if (!cuid.safeParse(rawId).success) return { ok: false, error: "Datos no válidos" };
  const raw = await db.rawPayload.findUnique({ where: { id: rawId }, select: { kind: true, profileId: true, signatureValid: true, error: true } });
  if (!raw?.profileId) return { ok: false, error: "Este payload no está asociado a ningún usuario (rechazado o desconocido)" };
  const r = raw.kind === "notification" ? await processNotificationPayload(rawId) : await processDataPayload(rawId);
  await db.auditLog.create({ data: { actorId: admin.id, action: "admin.reprocessed_raw", target: rawId, meta: { ok: r.ok } } });
  revalidatePath("/admin/integracion");
  return r.ok ? { ok: true, message: "Reprocesado" } : { ok: false, error: r.error ?? "Sigue fallando" };
}

export async function importHistoryAction(userId: string): Promise<AdminResult> {
  const admin = await assertAdmin();
  if (!uuid.safeParse(userId).success) return { ok: false, error: "Datos no válidos" };
  try {
    const r = await importHistory(userId);
    await db.auditLog.create({ data: { actorId: admin.id, action: "ingest.history_imported", target: userId, meta: r } });
    revalidatePath(`/admin/usuarios/${userId}`);
    const msg = `${r.documents} documentos de ROOK: ${r.created} nuevos, ${r.updated} actualizados`;
    return r.timedOut ? { ok: true, message: `${msg}. No dio tiempo a todo: vuelve a pulsar para seguir.` } : { ok: true, message: msg };
  } catch {
    return { ok: false, error: "No se pudo importar el histórico" };
  }
}

export async function reprocessUserAction(userId: string): Promise<AdminResult> {
  const admin = await assertAdmin();
  if (!uuid.safeParse(userId).success) return { ok: false, error: "Datos no válidos" };
  const r = await reprocessUser(userId);
  await db.auditLog.create({ data: { actorId: admin.id, action: "ingest.reprocessed", target: userId, meta: r } });
  return { ok: true, message: `${r.raws} documentos reprocesados` };
}
