/** Recordatorio "conecta tu wearable": a los 3, 7 y 14 días (máx. 3). Puro y testeable. */
export const REMINDER_DAYS = [3, 7, 14] as const;

export function reminderDue(p: { createdAt: Date; reminderCount: number; lastReminderAt: Date | null }, now = new Date()): boolean {
  if (p.reminderCount >= REMINDER_DAYS.length) return false;
  const ageDays = (now.getTime() - p.createdAt.getTime()) / 86_400_000;
  if (ageDays < REMINDER_DAYS[p.reminderCount]) return false;
  // Nunca dos recordatorios en menos de 2 días (p. ej. cuenta antigua que entra de golpe)
  return !p.lastReminderAt || now.getTime() - p.lastReminderAt.getTime() >= 2 * 86_400_000;
}

/** Reenvío de invitaciones pendientes: a los 3 y 7 días del último envío (máx. 3 envíos). */
export function inviteResendDue(i: { sentCount: number; lastSentAt: Date }, now = new Date()): boolean {
  if (i.sentCount >= 3) return false;
  const wait = i.sentCount <= 1 ? 3 : 4; // 3 días tras el 1.º, +4 (día 7) tras el 2.º
  return now.getTime() - i.lastSentAt.getTime() >= wait * 86_400_000;
}
