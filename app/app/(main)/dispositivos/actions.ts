"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { assertUser } from "@/lib/auth/guards";
import { disconnect, removeConnection, renameConnection, setPrimary } from "@/lib/connections";

export type ActionResult = { ok: boolean; error?: string };

const id = z.string().min(1).max(40);

export async function renameConnectionAction(connectionId: string, nickname: string): Promise<ActionResult> {
  const p = await assertUser();
  if (!id.safeParse(connectionId).success) return { ok: false, error: "Id no válido" };
  await renameConnection(p.id, connectionId, z.string().max(60).parse(nickname));
  revalidatePath("/app/dispositivos");
  return { ok: true };
}

export async function setPrimaryAction(connectionId: string): Promise<ActionResult> {
  const p = await assertUser();
  await setPrimary(p.id, id.parse(connectionId));
  revalidatePath("/app", "layout");
  return { ok: true };
}

export async function disconnectAction(connectionId: string): Promise<ActionResult> {
  const p = await assertUser();
  try {
    await disconnect(p, id.parse(connectionId));
  } catch {
    return { ok: false, error: "No hemos podido desconectar el dispositivo. Inténtalo de nuevo." };
  }
  revalidatePath("/app", "layout");
  return { ok: true };
}

export async function removeConnectionAction(connectionId: string): Promise<ActionResult> {
  const p = await assertUser();
  try {
    await removeConnection(p, id.parse(connectionId));
  } catch {
    return { ok: false, error: "No hemos podido eliminar el dispositivo. Inténtalo de nuevo." };
  }
  revalidatePath("/app", "layout");
  return { ok: true };
}
