"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { after } from "next/server";
import { z } from "zod";
import { LOCALE_COOKIE } from "@/i18n/config";
import { loadMetricRows } from "@/lib/analytics/data";
import { PREF_METRICS } from "@/lib/analytics/prefs";
import { assertUser } from "@/lib/auth/guards";
import { db } from "@/lib/db";
import { syncRookTimeZone } from "@/lib/rook/sync";
import { isTimeZone } from "@/lib/timezones";

export type SettingsState = { ok?: boolean; error?: string; fieldErrors?: Record<string, string>; message?: string };

export async function saveProfileSettings(_prev: SettingsState, form: FormData): Promise<SettingsState> {
  const profile = await assertUser();
  const parsed = z
    .object({
      fullName: z.string().trim().min(1, "Indica tu nombre").max(120),
      timeZone: z.string().refine(isTimeZone, "Zona horaria no válida"),
      locale: z.enum(["es", "en"]),
      bodyFigure: z.enum(["female", "male", ""]).transform((v) => v || null),
    })
    .safeParse({ fullName: form.get("fullName"), timeZone: form.get("timeZone"), locale: form.get("locale"), bodyFigure: form.get("bodyFigure") ?? "" });
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const i of parsed.error.issues) fieldErrors[String(i.path[0])] ??= i.message;
    return { fieldErrors };
  }
  await db.profile.update({ where: { id: profile.id }, data: parsed.data });
  (await cookies()).set(LOCALE_COOKIE, parsed.data.locale, { path: "/", maxAge: 31536000, sameSite: "lax" });
  if (parsed.data.timeZone !== profile.timeZone) after(() => syncRookTimeZone(profile.id));
  revalidatePath("/app", "layout");
  return { ok: true, message: "Perfil guardado" };
}

/** Figura del holograma del Inicio (se elige desde el propio panel). */
export async function setBodyFigureAction(figure: "female" | "male"): Promise<{ ok: boolean; error?: string }> {
  const profile = await assertUser();
  const v = z.enum(["female", "male"]).safeParse(figure);
  if (!v.success) return { ok: false, error: "Figura no válida" };
  await db.profile.update({ where: { id: profile.id }, data: { bodyFigure: v.data } });
  revalidatePath("/app", "layout");
  return { ok: true };
}

export async function saveSourcePreferences(_prev: SettingsState, form: FormData): Promise<SettingsState> {
  const profile = await assertUser();
  const { sources } = await loadMetricRows(profile.id);
  const prefs: Record<string, string> = {};
  for (const m of PREF_METRICS) {
    const v = form.get(m.key);
    if (typeof v === "string" && v && sources.includes(v)) prefs[m.key] = v;
  }
  await db.profile.update({ where: { id: profile.id }, data: { sourcePreferences: prefs } });
  revalidatePath("/app", "layout");
  return { ok: true, message: "Preferencias de fuente guardadas" };
}

export async function saveNotificationPrefs(_prev: SettingsState, form: FormData): Promise<SettingsState> {
  const profile = await assertUser();
  const prefs = { weeklySummary: form.get("weeklySummary") === "on", reconnect: form.get("reconnect") === "on", reminders: form.get("reminders") === "on" };
  await db.profile.update({ where: { id: profile.id }, data: { notificationPrefs: prefs } });
  await db.auditLog.create({ data: { actorId: profile.id, action: "settings.notifications", target: profile.id, meta: prefs } });
  revalidatePath("/app/ajustes");
  return { ok: true, message: "Notificaciones guardadas" };
}
