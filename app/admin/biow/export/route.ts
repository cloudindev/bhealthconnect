import { NextResponse } from "next/server";
import { assertAdmin, AuthError } from "@/lib/auth/guards";
import { db } from "@/lib/db";
import { toCsv } from "@/lib/export/csv";

export async function GET() {
  let admin;
  try {
    admin = await assertAdmin();
  } catch (e) {
    if (e instanceof AuthError) return NextResponse.json({ error: e.message }, { status: e.status });
    throw e;
  }
  const rows = await db.biowDevice.findMany({ include: { profile: { select: { email: true, fullName: true } } }, orderBy: { linkedAt: "desc" } });
  await db.auditLog.create({ data: { actorId: admin.id, action: "biow.exported", meta: { count: rows.length } } });
  const csv = toCsv(
    ["serial", "estado", "modelo", "nombre", "fecha_compra", "email", "usuario", "prueba", "vinculado", "verificado", "motivo_rechazo"],
    rows.map((d) => [
      d.serialNumber,
      d.status,
      d.model,
      d.nickname,
      d.purchasedAt?.toISOString().slice(0, 10),
      d.profile.email,
      d.profile.fullName,
      d.proofUrl ? "sí" : "no",
      d.linkedAt,
      d.verifiedAt,
      d.rejectReason,
    ]),
  );
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="biow-${new Date().toISOString().slice(0, 10)}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
