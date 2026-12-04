import "server-only";
import JSZip from "jszip";
import { db } from "@/lib/db";
import { toCsv } from "@/lib/export/csv";
import { METRIC_KEYS } from "@/lib/rook/normalize";

/** ZIP con todos los datos del usuario (portabilidad): JSON + CSV. */
export async function buildExportZip(profileId: string): Promise<Buffer> {
  const [profile, consents, connections, biow, metrics, events, raws, audit] = await Promise.all([
    db.profile.findUniqueOrThrow({
      where: { id: profileId },
      select: { id: true, email: true, fullName: true, timeZone: true, locale: true, rookUserId: true, sourcePreferences: true, notificationPrefs: true, bodyFigure: true, createdAt: true, onboardedAt: true },
    }),
    db.consent.findMany({ where: { profileId }, orderBy: { acceptedAt: "asc" } }),
    db.connection.findMany({ where: { profileId } }),
    db.biowDevice.findMany({ where: { profileId }, select: { serialNumber: true, model: true, nickname: true, purchasedAt: true, status: true, linkedAt: true, verifiedAt: true } }),
    db.dailyMetric.findMany({ where: { profileId }, orderBy: [{ date: "asc" }, { pillar: "asc" }] }),
    db.healthEvent.findMany({ where: { profileId }, orderBy: { datetime: "asc" } }),
    db.rawPayload.findMany({ where: { profileId }, orderBy: { receivedAt: "asc" }, select: { id: true, kind: true, dataStructure: true, source: true, documentVersion: true, datetime: true, receivedAt: true, payload: true } }),
    db.auditLog.findMany({ where: { OR: [{ actorId: profileId }, { target: profileId }] }, orderBy: { createdAt: "asc" }, select: { action: true, createdAt: true } }),
  ]);

  const zip = new JSZip();
  const json = (v: unknown) => JSON.stringify(v, null, 2);
  zip.file(
    "LEEME.txt",
    [
      "Exportación de tus datos de biow Health Connect",
      `Generada: ${new Date().toISOString()}`,
      "",
      "perfil.json, consentimientos.json, conexiones.json, biow.json: datos de tu cuenta.",
      "metricas_diarias.csv / .json: métricas normalizadas por día, pilar y wearable.",
      "eventos.json: eventos (actividades, mediciones puntuales).",
      "datos_en_bruto.jsonl: cada documento recibido de ROOK tal cual (una línea por documento).",
      "actividad_cuenta.json: registro de acciones sobre tu cuenta.",
    ].join("\n"),
  );
  zip.file("perfil.json", json(profile));
  zip.file("consentimientos.json", json(consents));
  zip.file("conexiones.json", json(connections));
  zip.file("biow.json", json(biow));
  zip.file("metricas_diarias.json", json(metrics.map((m) => ({ date: m.date.toISOString().slice(0, 10), pillar: m.pillar, source: m.source, documentVersion: m.documentVersion, metrics: m.metrics }))));
  zip.file(
    "metricas_diarias.csv",
    toCsv(
      ["fecha", "pilar", "fuente", "document_version", ...METRIC_KEYS],
      metrics.map((r) => {
        const m = r.metrics as Record<string, unknown>;
        return [r.date.toISOString().slice(0, 10), r.pillar, r.source, r.documentVersion, ...METRIC_KEYS.map((k) => (m[k] ?? null) as string | number | null)];
      }),
    ),
  );
  zip.file("eventos.json", json(events));
  zip.file("datos_en_bruto.jsonl", raws.map((r) => JSON.stringify(r)).join("\n"));
  zip.file("actividad_cuenta.json", json(audit));
  return zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE", compressionOptions: { level: 6 } });
}
