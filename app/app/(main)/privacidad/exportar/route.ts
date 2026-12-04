import { NextResponse } from "next/server";
import { buildExportZip } from "@/lib/account/export";
import { getCurrentProfile } from "@/lib/auth/guards";
import { db } from "@/lib/db";
import { rateLimit } from "@/lib/ratelimit";

export const maxDuration = 60;

/** Descarga de todos mis datos (ZIP con JSON + CSV). */
export async function GET() {
  const profile = await getCurrentProfile();
  if (!profile || profile.disabledAt || profile.deletedAt) return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  if (!(await rateLimit("export", profile.id, 5, "1 h")).success) return NextResponse.json({ error: "Demasiadas exportaciones; prueba en un rato" }, { status: 429 });
  const zip = await buildExportZip(profile.id);
  await db.auditLog.create({ data: { actorId: profile.id, action: "data.exported_all", target: profile.id, meta: { bytes: zip.length } } });
  return new NextResponse(new Uint8Array(zip), {
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename="biow-mis-datos-${new Date().toISOString().slice(0, 10)}.zip"`,
      "Cache-Control": "no-store",
    },
  });
}
