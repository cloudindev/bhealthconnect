import { NextResponse } from "next/server";
import { assertOwnership, AuthError, getCurrentProfile } from "@/lib/auth/guards";
import { proofSignedUrl } from "@/lib/biow/devices";
import { db } from "@/lib/db";

/** Redirige a una URL firmada (5 min) de la prueba de compra. Solo dueño o admin. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const profile = await getCurrentProfile();
  if (!profile || profile.disabledAt || profile.deletedAt) return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  const { id } = await params;
  const device = await db.biowDevice.findUnique({ where: { id }, select: { profileId: true, proofUrl: true } });
  try {
    assertOwnership(profile, device?.profileId, true);
  } catch (e) {
    if (e instanceof AuthError) return NextResponse.json({ error: "No encontrado" }, { status: 404 });
    throw e;
  }
  if (!device?.proofUrl) return NextResponse.json({ error: "Sin prueba de compra" }, { status: 404 });
  if (profile.id !== device.profileId) await db.auditLog.create({ data: { actorId: profile.id, action: "biow.proof_viewed", target: id } });
  const url = await proofSignedUrl(device.proofUrl);
  if (!url) return NextResponse.json({ error: "No disponible" }, { status: 404 });
  return NextResponse.redirect(url, { headers: { "Cache-Control": "no-store" } });
}
