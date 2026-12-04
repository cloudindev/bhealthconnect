"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { z } from "zod";
import { assertAdmin } from "@/lib/auth/guards";
import { BiowError, notifyBiowReviewed, reviewBiow } from "@/lib/biow/devices";

export async function reviewBiowAction(id: string, decision: "verify" | "reject", reason?: string): Promise<{ ok: boolean; error?: string }> {
  const admin = await assertAdmin();
  const input = z.object({ id: z.string().min(1).max(40), decision: z.enum(["verify", "reject"]), reason: z.string().trim().max(300).optional() }).safeParse({ id, decision, reason });
  if (!input.success) return { ok: false, error: "Datos no válidos" };
  try {
    const d = await reviewBiow(admin.id, input.data.id, input.data.decision, input.data.reason);
    after(() => notifyBiowReviewed(d));
  } catch (e) {
    return { ok: false, error: e instanceof BiowError ? e.message : "No se pudo actualizar" };
  }
  revalidatePath("/admin/biow");
  return { ok: true };
}
