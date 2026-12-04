import { NextResponse } from "next/server";
import { getCurrentProfile } from "@/lib/auth/guards";
import { db } from "@/lib/db";
import { rawWhere, type RawFilters } from "@/lib/analytics/raw-filters";
import { toCsv } from "@/lib/export/csv";
import { METRIC_KEYS } from "@/lib/rook/normalize";

const MAX = 5000;

/** Exporta: format=json → payloads en bruto (filtrados, máx. 5000); format=csv → métricas diarias normalizadas. */
export async function GET(req: Request) {
  const profile = await getCurrentProfile();
  if (!profile || profile.disabledAt || profile.deletedAt) return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  const sp = Object.fromEntries(new URL(req.url).searchParams) as RawFilters & { format?: string };
  const stamp = new Date().toISOString().slice(0, 10);
  await db.auditLog.create({ data: { actorId: profile.id, action: "data.exported", target: profile.id, meta: { format: sp.format ?? "json" } } });

  if (sp.format === "csv") {
    const rows = await db.dailyMetric.findMany({ where: { profileId: profile.id }, orderBy: [{ date: "asc" }, { pillar: "asc" }, { source: "asc" }] });
    const csv = toCsv(
      ["fecha", "pilar", "fuente", "document_version", ...METRIC_KEYS],
      rows.map((r) => {
        const m = r.metrics as Record<string, unknown>;
        return [r.date.toISOString().slice(0, 10), r.pillar, r.source, r.documentVersion, ...METRIC_KEYS.map((k) => (m[k] ?? null) as string | number | null)];
      }),
    );
    return new NextResponse(csv, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="biow-metricas-${stamp}.csv"`, "Cache-Control": "no-store" } });
  }

  const raws = await db.rawPayload.findMany({
    where: rawWhere(profile.id, sp),
    orderBy: { receivedAt: "desc" },
    take: MAX,
    select: { id: true, kind: true, dataStructure: true, source: true, documentVersion: true, datetime: true, receivedAt: true, payload: true },
  });
  return new NextResponse(JSON.stringify({ exportedAt: new Date().toISOString(), count: raws.length, truncated: raws.length === MAX, items: raws }, null, 2), {
    headers: { "Content-Type": "application/json; charset=utf-8", "Content-Disposition": `attachment; filename="biow-datos-en-bruto-${stamp}.json"`, "Cache-Control": "no-store" },
  });
}
