export type NotificationKey = "reconnect" | "reminders" | "weeklySummary";

/** Preferencias de notificación (por defecto activadas). El resumen semanal además exige consentimiento c. */
export function wantsEmail(prefs: unknown, key: NotificationKey): boolean {
  if (!prefs || typeof prefs !== "object") return true;
  return (prefs as Record<string, unknown>)[key] !== false;
}
