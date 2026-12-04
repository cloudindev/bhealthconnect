import "server-only";
import { db } from "@/lib/db";
import { sendEmail } from "@/lib/email/send";
import { appUrl } from "@/lib/env";
import { wantsEmail } from "./prefs";
import ReconnectEmail from "@/emails/reconnect";

const THROTTLE_MS = 24 * 3_600_000;

/**
 * Email "Vuelve a conectar tu dispositivo" ligado a una incidencia. Como mucho uno
 * por fuente y usuario cada 24 h. Marca `emailedAt` en la incidencia. Nunca lanza.
 */
export async function sendReconnectEmail(incidentId: string, opts: { force?: boolean } = {}): Promise<"sent" | "skipped"> {
  try {
    const inc = await db.incident.findUnique({ where: { id: incidentId }, include: { profile: { select: { id: true, email: true, notificationPrefs: true, deletedAt: true, disabledAt: true } } } });
    if (!inc?.profile || !inc.dataSource || inc.profile.deletedAt || inc.profile.disabledAt) return "skipped";
    if (!opts.force && !wantsEmail(inc.profile.notificationPrefs, "reconnect")) return "skipped";
    if (!opts.force) {
      const recent = await db.incident.findFirst({
        where: { profileId: inc.profileId, dataSource: inc.dataSource, emailedAt: { gt: new Date(Date.now() - THROTTLE_MS) } },
        select: { id: true },
      });
      if (recent) return "skipped";
    }
    const r = await sendEmail({
      to: inc.profile.email,
      subject: `Vuelve a conectar tu ${inc.dataSource}`,
      react: ReconnectEmail({ source: inc.dataSource, reason: inc.action === "user_data_sync_stalled" ? "stalled" : "permission", url: appUrl("/app/dispositivos") }),
      tags: [{ name: "type", value: "reconnect" }],
    });
    if (!r.ok) return "skipped";
    await db.incident.update({ where: { id: inc.id }, data: { emailedAt: new Date() } });
    return "sent";
  } catch (e) {
    console.warn("[notify] email de reconexión falló", e instanceof Error ? e.message : "error");
    return "skipped";
  }
}
