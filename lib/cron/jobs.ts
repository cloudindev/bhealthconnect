import "server-only";
import { db } from "@/lib/db";
import { sendEmail } from "@/lib/email/send";
import { appUrl } from "@/lib/env";
import { hasScope } from "@/lib/consent";
import { processDataPayload, storeRaw } from "@/lib/ingest/process";
import { resendInvite } from "@/lib/invites";
import { wantsEmail } from "@/lib/notify/prefs";
import { sendReconnectEmail } from "@/lib/notify/reconnect";
import { weeklyKpis } from "@/lib/analytics/weekly";
import { getSummary, resendRejected } from "@/lib/rook/client";
import { RookError } from "@/lib/rook/http";
import type { PillarKey } from "@/lib/rook/config";
import { forEachLimited, localDate } from "./auth";
import { inviteResendDue, reminderDue } from "./reminders-rules";
import ReminderEmail from "@/emails/reminder";
import WeeklySummaryEmail from "@/emails/weekly-summary";

const BUDGET_MS = 250_000; // maxDuration de la ruta: 300 s
const PILLARS: PillarKey[] = ["sleep", "physical", "body"];
const active = { deletedAt: null, disabledAt: null } as const;

/**
 * 03:30 — Reconciliación: resúmenes de ayer y anteayer por API para cuentas con
 * conexiones activas. 204 → sin datos; 422 → no se reintenta. Idempotente.
 */
export async function reconcileJob(now = new Date()) {
  const deadline = Date.now() + BUDGET_MS;
  const profiles = await db.profile.findMany({ where: { ...active, connections: { some: { status: "CONNECTED" } } }, select: { id: true, rookUserId: true, timeZone: true } });
  const stats = { users: profiles.length, fetched: 0, empty: 0, unprocessable: 0, errors: 0, timedOut: false };
  const r = await forEachLimited(profiles, 4, deadline, async (p) => {
    for (const offset of [-1, -2]) {
      const date = localDate(p.timeZone, offset, now);
      for (const pillar of PILLARS) {
        try {
          const doc = await getSummary(pillar, p.rookUserId, date);
          if (!doc) {
            stats.empty++;
            continue;
          }
          const raw = await storeRaw({ kind: "pull", body: doc, profileId: p.id, signatureValid: true });
          await processDataPayload(raw.id);
          stats.fetched++;
        } catch (e) {
          if (e instanceof RookError && e.unprocessable) stats.unprocessable++;
          else {
            stats.errors++;
            console.warn("[cron:reconcile] error", pillar, e instanceof Error ? e.message : "error");
          }
        }
      }
    }
  });
  stats.timedOut = r.timedOut;
  return { ...stats, purgedOrphanRaws: await purgeOrphanRaws(now) };
}

/** Retención de webhooks rechazados o de usuarios desconocidos (sin cuenta asociada). */
export const ORPHAN_RAW_RETENTION_DAYS = 30;

/** Borra los raws sin usuario (firma inválida, client_uuid ajeno, user_id desconocido) con más de 30 días. */
export async function purgeOrphanRaws(now = new Date()): Promise<number> {
  const before = new Date(now.getTime() - ORPHAN_RAW_RETENTION_DAYS * 86_400_000);
  const { count } = await db.rawPayload.deleteMany({ where: { profileId: null, receivedAt: { lt: before } } });
  return count;
}

/** 04:00 — Pide a ROOK reenviar las notificaciones rechazadas de las últimas 48 h. */
export async function resendJob(now = new Date()) {
  const start = new Date(now.getTime() - 2 * 86_400_000).toISOString().slice(0, 10);
  const finish = now.toISOString().slice(0, 10);
  await resendRejected(start, finish);
  await db.auditLog.create({ data: { actorId: null, action: "cron.resend_rejected", meta: { start, finish } } });
  return { start, finish };
}

/** 09:00 — Recordatorios de onboarding (3/7/14 días, máx. 3), invitaciones y reconexión. */
export async function remindersJob(now = new Date()) {
  const deadline = Date.now() + BUDGET_MS;
  const stats = { reminders: 0, invites: 0, reconnect: 0 };

  // a) Cuentas sin ningún wearable conectado
  const candidates = await db.profile.findMany({
    where: { ...active, reminderCount: { lt: 3 }, createdAt: { lte: new Date(now.getTime() - 3 * 86_400_000) }, connections: { none: { status: "CONNECTED" } } },
    select: { id: true, email: true, fullName: true, createdAt: true, reminderCount: true, lastReminderAt: true, notificationPrefs: true },
    take: 500,
  });
  await forEachLimited(candidates.filter((p) => reminderDue(p, now) && wantsEmail(p.notificationPrefs, "reminders")), 4, deadline, async (p) => {
    const r = await sendEmail({
      to: p.email,
      subject: "Conecta tu reloj con biow",
      react: ReminderEmail({ name: p.fullName?.split(" ")[0], url: appUrl("/app/dispositivos"), attempt: p.reminderCount + 1 }),
      tags: [{ name: "type", value: "reminder" }],
    });
    if (!r.ok) return;
    await db.profile.update({ where: { id: p.id }, data: { reminderCount: { increment: 1 }, lastReminderAt: now } });
    stats.reminders++;
  });

  // b) Invitaciones sin abrir: reenvío con token nuevo
  const invites = await db.invite.findMany({ where: { status: "PENDING", expiresAt: { gt: now }, sentCount: { lt: 3 } }, take: 500 });
  await forEachLimited(invites.filter((i) => inviteResendDue(i, now)), 4, deadline, async (i) => {
    try {
      await resendInvite(i.id, null);
      stats.invites++;
    } catch {
      /* revocada entre medias */
    }
  });

  // c) Reconexión: incidencias abiertas sin email (fallo al enviar) o con el último hace > 3 días (máx. 10 días)
  const incidents = await db.incident.findMany({
    where: {
      resolvedAt: null,
      action: { in: ["user_permission_failed", "user_data_sync_stalled"] },
      createdAt: { gte: new Date(now.getTime() - 10 * 86_400_000) },
      OR: [{ emailedAt: null }, { emailedAt: { lt: new Date(now.getTime() - 3 * 86_400_000) } }],
    },
    select: { id: true },
    take: 500,
  });
  await forEachLimited(incidents, 4, deadline, async (i) => {
    if ((await sendReconnectEmail(i.id)) === "sent") stats.reconnect++;
  });
  return stats;
}

/** Lunes 08:00 — Resumen semanal (solo con consentimiento c y preferencia activada). */
export async function weeklyJob(now = new Date()) {
  const deadline = Date.now() + BUDGET_MS;
  const end = new Date(now.getTime() - 86_400_000).toISOString().slice(0, 10); // domingo
  const start = new Date(now.getTime() - 7 * 86_400_000).toISOString().slice(0, 10); // lunes anterior
  const prevStart = new Date(now.getTime() - 14 * 86_400_000).toISOString().slice(0, 10);
  const profiles = await db.profile.findMany({
    where: { ...active, consents: { some: { withdrawnAt: null } }, dailyMetrics: { some: { date: { gte: new Date(start) } } } },
    select: { id: true, email: true, fullName: true, notificationPrefs: true, consents: true, connections: { where: { isPrimary: true }, select: { dataSource: true } } },
  });
  const range = `${new Intl.DateTimeFormat("es-ES", { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(start))} – ${new Intl.DateTimeFormat("es-ES", { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(end))}`;
  const stats = { eligible: 0, sent: 0 };
  const eligible = profiles.filter((p) => hasScope(p.consents, "marketing") && wantsEmail(p.notificationPrefs, "weeklySummary"));
  stats.eligible = eligible.length;
  await forEachLimited(eligible, 4, deadline, async (p) => {
    const rows = await db.dailyMetric.findMany({ where: { profileId: p.id, date: { gte: new Date(prevStart), lte: new Date(end) } }, select: { date: true, source: true, metrics: true } });
    // Un solo dispositivo (el principal o, si no hay, el que más datos tiene): sin mezclar fuentes
    const count = new Map<string, number>();
    for (const r of rows) count.set(r.source, (count.get(r.source) ?? 0) + 1);
    const primary = p.connections[0]?.dataSource;
    const source = primary && count.has(primary) ? primary : [...count].sort((a, b) => b[1] - a[1])[0]?.[0];
    const kpis = weeklyKpis(
      rows.filter((r) => r.source === source).map((r) => ({ date: r.date.toISOString().slice(0, 10), source: r.source, metrics: r.metrics as Record<string, unknown> })),
      start,
      end,
      prevStart,
      { primary: source },
    );
    if (!kpis.length) return;
    const r = await sendEmail({
      to: p.email,
      subject: `Tu semana con biow (${range})`,
      react: WeeklySummaryEmail({ name: p.fullName?.split(" ")[0], range, kpis, url: appUrl("/app"), prefsUrl: appUrl("/app/ajustes") }),
      tags: [{ name: "type", value: "weekly" }],
    });
    if (r.ok) stats.sent++;
  });
  return stats;
}
