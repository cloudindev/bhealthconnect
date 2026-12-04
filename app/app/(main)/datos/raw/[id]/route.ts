import { NextResponse } from "next/server";
import { getCurrentProfile } from "@/lib/auth/guards";
import { db } from "@/lib/db";

/** Payload completo de un RawPayload propio (para el visor JSON). */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const profile = await getCurrentProfile();
  if (!profile || profile.disabledAt || profile.deletedAt) return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  const { id } = await params;
  const raw = await db.rawPayload.findFirst({ where: { id, profileId: profile.id }, select: { payload: true } });
  if (!raw) return NextResponse.json({ error: "No encontrado" }, { status: 404 });
  return NextResponse.json(raw.payload, { headers: { "Cache-Control": "private, no-store" } });
}
