"use server";

import { revalidatePath } from "next/cache";
import { assertAdmin } from "@/lib/auth/guards";
import { createInvite, inviteInput, parseInviteCsv, resendInvite, revokeInvite } from "@/lib/invites";

export type InviteFormState = { ok?: boolean; message?: string; error?: string };

export async function inviteOneAction(_prev: InviteFormState, form: FormData): Promise<InviteFormState> {
  const admin = await assertAdmin();
  const parsed = inviteInput.safeParse({ email: form.get("email"), name: form.get("name") });
  if (!parsed.success) return { error: "Email no válido" };
  const { reused } = await createInvite(parsed.data, admin.id);
  revalidatePath("/admin/invitaciones");
  return { ok: true, message: reused ? `Ya tenía una invitación activa: la hemos reenviado a ${parsed.data.email}.` : `Invitación enviada a ${parsed.data.email}.` };
}

export async function previewCsvAction(csv: string) {
  await assertAdmin();
  return parseInviteCsv(csv.slice(0, 200_000));
}

export async function inviteCsvAction(csv: string): Promise<InviteFormState> {
  const admin = await assertAdmin();
  const { rows, errors } = parseInviteCsv(csv.slice(0, 200_000));
  if (!rows.length) return { error: "No hay filas válidas" };
  if (rows.length > 500) return { error: "Máximo 500 invitaciones por fichero" };
  let sent = 0;
  for (const r of rows) {
    await createInvite(r, admin.id);
    sent++;
  }
  revalidatePath("/admin/invitaciones");
  return { ok: true, message: `${sent} invitaciones enviadas${errors.length ? ` · ${errors.length} filas descartadas` : ""}.` };
}

export async function resendInviteAction(id: string): Promise<InviteFormState> {
  const admin = await assertAdmin();
  try {
    await resendInvite(id, admin.id);
  } catch (e) {
    return { error: e instanceof Error ? e.message : "No se pudo reenviar" };
  }
  revalidatePath("/admin/invitaciones");
  return { ok: true, message: "Invitación reenviada con un enlace nuevo." };
}

export async function revokeInviteAction(id: string): Promise<InviteFormState> {
  const admin = await assertAdmin();
  await revokeInvite(id, admin.id);
  revalidatePath("/admin/invitaciones");
  return { ok: true, message: "Invitación revocada." };
}
