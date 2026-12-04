"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { z } from "zod";
import { assertUser } from "@/lib/auth/guards";
import { BiowError, linkBiow, notifyBiowLinked, unlinkBiow, updateBiow } from "@/lib/biow/devices";
import { db } from "@/lib/db";
import { rateLimit } from "@/lib/ratelimit";

export type BiowFormState = { ok?: boolean; error?: string; fieldErrors?: Record<string, string>; message?: string };

const details = z.object({
  model: z.string().trim().max(60).optional(),
  nickname: z.string().trim().max(60).optional(),
  purchasedAt: z
    .string()
    .optional()
    .transform((v) => (v ? v : undefined))
    .refine((v) => !v || (/^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v))), "Fecha no válida")
    .refine((v) => !v || new Date(v) <= new Date(), "La fecha no puede ser futura")
    .refine((v) => !v || new Date(v) >= new Date("2015-01-01"), "Fecha no válida"),
});

function parseDetails(form: FormData) {
  const parsed = details.safeParse({
    model: form.get("model") ?? undefined,
    nickname: form.get("nickname") ?? undefined,
    purchasedAt: form.get("purchasedAt") ?? undefined,
  });
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const i of parsed.error.issues) fieldErrors[String(i.path[0])] ??= i.message;
    return { ok: false as const, fieldErrors };
  }
  const proof = form.get("proof");
  return {
    ok: true as const,
    data: {
      model: parsed.data.model || null,
      nickname: parsed.data.nickname || null,
      purchasedAt: parsed.data.purchasedAt ? new Date(`${parsed.data.purchasedAt}T00:00:00Z`) : null,
      proof: proof instanceof File && proof.size > 0 ? proof : null,
    },
  };
}

/** Alta de un biow (onboarding o Dispositivos). */
export async function linkBiowAction(_prev: BiowFormState, form: FormData): Promise<BiowFormState> {
  const profile = await assertUser();
  if (!(await rateLimit("biow", profile.id, 10, "1 h")).success) return { error: "Demasiados intentos. Prueba de nuevo en un rato." };
  const d = parseDetails(form);
  if (!d.ok) return { fieldErrors: d.fieldErrors };
  try {
    const device = await linkBiow(profile, { serial: String(form.get("serial") ?? ""), ...d.data });
    after(() => notifyBiowLinked(device));
  } catch (e) {
    if (e instanceof BiowError) return { fieldErrors: /serie/i.test(e.message) ? { serial: e.message } : {}, error: /serie/i.test(e.message) ? undefined : e.message };
    throw e;
  }
  if (form.get("intent") === "onboarding") {
    if (!profile.onboardedAt) {
      await db.profile.update({ where: { id: profile.id }, data: { onboardedAt: new Date() } });
      await db.auditLog.create({ data: { actorId: profile.id, action: "onboarding.completed", target: profile.id } });
    }
    redirect("/app/onboarding?step=5");
  }
  revalidatePath("/app/dispositivos");
  return { ok: true, message: "biow vinculado. Revisaremos la prueba de compra y te avisaremos." };
}

export async function updateBiowAction(_prev: BiowFormState, form: FormData): Promise<BiowFormState> {
  const profile = await assertUser();
  if (!(await rateLimit("biow", profile.id, 20, "1 h")).success) return { error: "Demasiados intentos. Prueba de nuevo en un rato." };
  const id = z.string().min(1).max(40).safeParse(form.get("id"));
  if (!id.success) return { error: "Dispositivo no válido" };
  const d = parseDetails(form);
  if (!d.ok) return { fieldErrors: d.fieldErrors };
  try {
    await updateBiow(profile, id.data, d.data);
  } catch (e) {
    if (e instanceof BiowError) return { error: e.message };
    throw e;
  }
  revalidatePath("/app/dispositivos");
  return { ok: true, message: "Cambios guardados" };
}

export async function unlinkBiowAction(id: string): Promise<{ ok: boolean; error?: string }> {
  const profile = await assertUser();
  try {
    await unlinkBiow(profile, z.string().min(1).max(40).parse(id));
  } catch (e) {
    return { ok: false, error: e instanceof BiowError ? e.message : "No hemos podido desvincular el dispositivo" };
  }
  revalidatePath("/app/dispositivos");
  return { ok: true };
}
