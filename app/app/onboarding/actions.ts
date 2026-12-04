"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { z } from "zod";
import { assertUser } from "@/lib/auth/guards";
import { isScope, recordConsent, type ConsentScope } from "@/lib/consent";
import { db } from "@/lib/db";
import { LOCALE_COOKIE } from "@/i18n/config";
import { syncRookTimeZone } from "@/lib/rook/sync";
import { isTimeZone } from "@/lib/timezones";

export type StepState = { error?: string; fieldErrors?: Record<string, string> };

export async function saveProfileStep(_prev: StepState, form: FormData): Promise<StepState> {
  const profile = await assertUser();
  const parsed = z
    .object({
      fullName: z.string().trim().min(1, "Indica tu nombre").max(120),
      timeZone: z.string().refine(isTimeZone, "Zona horaria no válida"),
      locale: z.enum(["es", "en"]),
      bodyFigure: z.enum(["female", "male", ""]).optional().transform((v) => v || null),
    })
    .safeParse(Object.fromEntries(form));
  if (!parsed.success) {
    const fe: Record<string, string> = {};
    for (const i of parsed.error.issues) fe[String(i.path[0])] ??= i.message;
    return { fieldErrors: fe };
  }
  const updated = await db.profile.update({ where: { id: profile.id }, data: parsed.data });
  (await cookies()).set(LOCALE_COOKIE, parsed.data.locale, { path: "/", maxAge: 31536000, sameSite: "lax" });
  // La zona horaria se envía a ROOK en segundo plano (no bloquea la respuesta)
  if (updated.timeZone !== profile.timeZone || !profile.rookTimeZoneSetAt) after(() => syncRookTimeZone(updated.id));
  redirect("/app/onboarding?step=2");
}

export async function saveConsentStep(_prev: StepState, form: FormData): Promise<StepState> {
  const profile = await assertUser();
  const scopes = form.getAll("scope").filter(isScope) as ConsentScope[];
  await recordConsent(profile.id, scopes);
  const returnTo = form.get("returnTo");
  if (typeof returnTo === "string" && returnTo.startsWith("/app/")) redirect(returnTo);
  redirect(scopes.includes("wearable_data") ? "/app/onboarding?step=3" : "/app/onboarding?step=4");
}

export async function completeOnboarding(): Promise<void> {
  const profile = await assertUser();
  if (!profile.onboardedAt) {
    await db.profile.update({ where: { id: profile.id }, data: { onboardedAt: new Date() } });
    await db.auditLog.create({ data: { actorId: profile.id, action: "onboarding.completed", target: profile.id } });
  }
  redirect("/app/onboarding?step=5");
}
