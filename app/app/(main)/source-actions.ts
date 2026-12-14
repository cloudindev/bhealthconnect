"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { assertUser } from "@/lib/auth/guards";
import { loadMetricRows } from "@/lib/analytics/data";
import { SOURCE_COOKIE } from "@/lib/analytics/source-cookie";

/** Recuerda el dispositivo elegido en la barra lateral. Siempre hay uno: no hay vista combinada. */
export async function setSourceAction(source: string): Promise<{ ok: boolean; error?: string }> {
  const p = await assertUser();
  const jar = await cookies();
  const { sources } = await loadMetricRows(p.id);
  if (typeof source !== "string" || !sources.includes(source)) return { ok: false, error: "Dispositivo no disponible" };
  jar.set(SOURCE_COOKIE, encodeURIComponent(source), { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 365 });
  revalidatePath("/app", "layout");
  return { ok: true };
}
