/**
 * Dispara webhooks de ROOK (firmados con ROOK_WEBHOOK_SIGNING_KEY si existe) contra la app.
 *   pnpm rook:simulate [--user demo@biow.test] [--source Garmin] [--days 3] [--url http://localhost:3333] [--bad]
 * Envía: N días de resúmenes, un duplicado, una versión mayor, una notificación y (con --bad)
 * uno con firma incorrecta. No imprime payloads ni firmas.
 */
import { parseArgs } from "node:util";
import { db } from "@/lib/db";
import { generateMockHistory, mockNotification } from "@/lib/rook/mock-data";
import { computeRookHash, dataParts, notificationParts } from "@/lib/rook/signature";

type Json = Record<string, unknown>;

async function main() {
  const { values } = parseArgs({
    options: {
      user: { type: "string", default: "demo@biow.test" },
      source: { type: "string", default: "Garmin" },
      days: { type: "string", default: "3" },
      url: { type: "string", default: process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3333" },
      bad: { type: "boolean", default: false },
    },
  });
  const u = values.user!.toLowerCase();
  const profile = await db.profile.findFirst({ where: u.includes("@") ? { email: u } : { OR: [{ id: u }, { rookUserId: u }] }, select: { email: true, rookUserId: true } });
  if (!profile) throw new Error(`Usuario no encontrado: ${u} (crea uno con pnpm db:seed)`);
  const key = process.env.ROOK_WEBHOOK_SIGNING_KEY;
  const clientUuid = process.env.ROOK_CLIENT_UUID ?? "";
  if (!key) console.warn("⚠ Sin ROOK_WEBHOOK_SIGNING_KEY: se envía sin firma (la app solo lo acepta con ROOK_ENV=sandbox).");

  const send = async (label: string, kind: "data" | "notifications", body: Json, hash?: string) => {
    const h = hash ?? (key ? computeRookHash(key, kind === "data" ? dataParts(body) : notificationParts(body)) : undefined);
    const res = await fetch(`${values.url}/api/webhooks/rook/${kind}`, {
      method: "POST",
      headers: { "content-type": "application/json", ...(h ? { "x-rook-hash": h } : {}) },
      body: JSON.stringify(body),
    });
    console.log(`${String(res.status).padEnd(4)} ${kind.padEnd(13)} ${label}`);
    return res.status;
  };

  const today = new Date().toISOString().slice(0, 10);
  const docs = generateMockHistory({ userId: profile.rookUserId, clientUuid, source: values.source!, endDate: today, days: Math.max(1, Number(values.days)) });
  console.log(`→ ${values.url} · ${profile.email} · ${values.source} · ${docs.length} documentos\n`);
  for (const d of docs) await send(`${d.data_structure} v${d.document_version}`, "data", d);
  const last = docs[docs.length - 1];
  await send(`${last.data_structure} repetido (no debe duplicar)`, "data", last);
  await send(`${last.data_structure} v2 (debe actualizar)`, "data", { ...last, document_version: 2 });
  await send("user_connected", "notifications", mockNotification({ userId: profile.rookUserId, clientUuid, action: "user_connected", dataSource: values.source }));
  if (values.bad) await send(key ? "firma incorrecta (debe dar 401)" : "firma incorrecta (sin clave configurada: sandbox la acepta)", "data", last, "0".repeat(64));
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exit(1);
  });
