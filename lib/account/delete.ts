import "server-only";
import { db } from "@/lib/db";
import { sendEmail } from "@/lib/email/send";
import { LEGAL } from "@/lib/legal";
import { APP_SOURCES } from "@/lib/devices";
import { getAuthorizedSources, revokeSource } from "@/lib/rook/client";
import { isAuthorizerSource } from "@/lib/rook/config";
import { createAdminClient } from "@/lib/supabase/server";
import AccountDeletedEmail from "@/emails/account-deleted";

/** Borra recursivamente la carpeta <uid>/ de un bucket. Devuelve cuántos ficheros. */
async function removeFolder(bucket: string, prefix: string): Promise<number> {
  const storage = createAdminClient().storage.from(bucket);
  let removed = 0;
  const walk = async (path: string): Promise<void> => {
    const { data } = await storage.list(path, { limit: 1000 });
    const files: string[] = [];
    for (const item of data ?? []) {
      const full = `${path}/${item.name}`;
      if (item.id === null) await walk(full); // carpeta
      else files.push(full);
    }
    if (files.length) {
      const { error } = await storage.remove(files);
      if (!error) removed += files.length;
    }
  };
  await walk(prefix);
  return removed;
}

/** Revoca en ROOK todas las fuentes (las que ROOK dice autorizadas y las que conocemos). */
export async function revokeAllSources(profile: { id: string; rookUserId: string }): Promise<{ revoked: string[]; failed: string[] }> {
  const known = await db.connection.findMany({ where: { profileId: profile.id, status: { not: "DISCONNECTED" } }, select: { dataSource: true } });
  const set = new Set(known.map((c) => c.dataSource));
  try {
    for (const s of await getAuthorizedSources(profile.rookUserId)) if (s.authorized) set.add(s.data_source);
  } catch {
    /* si ROOK no responde, revocamos al menos las conocidas */
  }
  const revoked: string[] = [];
  const failed: string[] = [];
  for (const source of set) {
    if (!isAuthorizerSource(source) && !APP_SOURCES.includes(source)) continue;
    try {
      await revokeSource(profile.rookUserId, source);
      revoked.push(source);
    } catch {
      failed.push(source);
    }
  }
  return { revoked, failed };
}

/**
 * Elimina una cuenta (derecho de supresión):
 * 1. Revoca todas las fuentes en ROOK. TODO(ROOK): la API no expone borrado de usuario;
 *    si hay fallos se abre una incidencia para pedir el borrado a ROOK manualmente.
 * 2. Borra los archivos (pruebas de compra, avatar).
 * 3. Envía el email de confirmación.
 * 4. Borra el usuario de Supabase Auth → cascada a perfil y todos sus datos.
 * 5. Deja constancia en AuditLog (sin datos de salud).
 */
export async function deleteAccount(profileId: string, actorId: string | null, reason: "user" | "admin" = "user") {
  const profile = await db.profile.findUniqueOrThrow({ where: { id: profileId }, select: { id: true, email: true, fullName: true, rookUserId: true } });
  const rook = await revokeAllSources(profile);
  const files = (await removeFolder("biow-proofs", profile.id)) + (await removeFolder("avatars", profile.id));

  await sendEmail({
    to: profile.email,
    subject: "Tu cuenta de biow Health Connect se ha eliminado",
    react: AccountDeletedEmail({ name: profile.fullName?.split(" ")[0], supportEmail: LEGAL.supportEmail }),
    tags: [{ name: "type", value: "account_deleted" }],
  }).catch(() => null);

  // Datos sin FK al perfil: invitaciones por email y raws rechazados/huérfanos con su rookUserId
  await db.invite.deleteMany({ where: { OR: [{ profileId }, { email: profile.email }] } });
  await db.rawPayload.deleteMany({ where: { OR: [{ profileId }, { rookUserId: profile.rookUserId }] } });

  const { error } = await createAdminClient().auth.admin.deleteUser(profile.id);
  if (error) throw new Error("No se pudo eliminar el usuario de autenticación");
  // Por si el usuario de Auth no existía (perfil huérfano)
  await db.profile.deleteMany({ where: { id: profile.id } });

  await db.auditLog.create({
    data: { actorId, action: "account.deleted", target: profile.id, meta: { reason, rookRevoked: rook.revoked, rookFailed: rook.failed, files } },
  });
  if (rook.failed.length) {
    await db.incident.create({
      data: { profileId: null, action: "account_deleted_rook_pending", severity: "ERROR", message: `Revocar manualmente en ROOK (user_id ${profile.rookUserId}): ${rook.failed.join(", ")}` },
    });
  }
  return { revoked: rook.revoked, failed: rook.failed, files };
}
