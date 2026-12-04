/**
 * Cuenta demo con 90 días de datos de varios wearables (mock determinista).
 *   pnpm db:seed [--email demo@biow.test] [--password X] [--days 90] [--reset]
 * Si la cuenta existe, actualiza la contraseña (y con --reset borra y regenera sus datos).
 * No envía emails ni llama a ROOK.
 */
import { randomBytes } from "node:crypto";
import { parseArgs } from "node:util";
import { createClient } from "@supabase/supabase-js";
import { db } from "@/lib/db";
import { ingestBulk } from "@/lib/ingest/bulk";
import { LEGAL } from "@/lib/legal";
import { generateMockHistory } from "@/lib/rook/mock-data";

const SOURCES = [
  { source: "Oura", primary: true },
  { source: "Garmin", primary: false },
  { source: "Withings", primary: false },
];

async function main() {
  const { values } = parseArgs({
    options: { email: { type: "string", default: "demo@biow.test" }, password: { type: "string" }, days: { type: "string", default: "90" }, reset: { type: "boolean", default: false } },
  });
  const email = values.email!.toLowerCase();
  const password = values.password ?? `Demo-${randomBytes(6).toString("base64url")}`;
  const days = Math.min(365, Math.max(1, Number(values.days)));
  const admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false, autoRefreshToken: false } });

  let profile = await db.profile.findUnique({ where: { email } });
  if (profile) {
    const { error } = await admin.auth.admin.updateUserById(profile.id, { password });
    if (error) throw new Error(`No se pudo actualizar la contraseña: ${error.message}`);
    if (values.reset) {
      await db.$transaction([
        db.dailyMetric.deleteMany({ where: { profileId: profile.id } }),
        db.healthEvent.deleteMany({ where: { profileId: profile.id } }),
        db.rawPayload.deleteMany({ where: { profileId: profile.id } }),
        db.connection.deleteMany({ where: { profileId: profile.id } }),
      ]);
    }
  } else {
    const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { full_name: "Demo biow" } });
    if (error || !data.user) throw new Error(`No se pudo crear el usuario: ${error?.message}`);
    profile = await db.profile.findUniqueOrThrow({ where: { id: data.user.id } });
  }

  profile = await db.profile.update({
    where: { id: profile.id },
    data: { fullName: "Demo biow", onboardedAt: profile.onboardedAt ?? new Date(), timeZone: "Europe/Madrid", locale: "es", notificationPrefs: { weeklySummary: true, reconnect: true, reminders: true } },
  });
  if (!(await db.consent.findFirst({ where: { profileId: profile.id, withdrawnAt: null } }))) {
    await db.consent.create({ data: { profileId: profile.id, version: LEGAL.consentVersion, scopes: ["wearable_data", "research_anonymized", "marketing"] } });
  }

  const endDate = new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);
  for (const { source, primary } of SOURCES) {
    await db.connection.upsert({
      where: { profileId_dataSource: { profileId: profile.id, dataSource: source } },
      update: { status: "CONNECTED", isPrimary: primary },
      create: { profileId: profile.id, dataSource: source, status: "CONNECTED", isPrimary: primary, connectedAt: new Date(Date.now() - days * 86_400_000) },
    });
    const docs = generateMockHistory({ userId: profile.rookUserId, clientUuid: process.env.ROOK_CLIENT_UUID ?? "demo", source, endDate, days });
    const t = Date.now();
    const s = await ingestBulk(profile.id, docs, "mock");
    console.log(`${source.padEnd(9)} ${docs.length} documentos → ${s.created} nuevos, ${s.updated} actualizados, ${s.skipped} sin cambios, ${s.errors} errores (${Math.round((Date.now() - t) / 1000)} s)`);
  }

  const serial = "DEMO000001";
  const biow = await db.biowDevice.findUnique({ where: { serialNumber: serial } });
  if (!biow || biow.profileId === profile.id || biow.status === "UNLINKED") {
    await db.biowDevice.upsert({
      where: { serialNumber: serial },
      update: { profileId: profile.id, status: "ACTIVE", verifiedAt: new Date() },
      create: { serialNumber: serial, profileId: profile.id, model: "biow", nickname: "Casa", status: "ACTIVE", verifiedAt: new Date(), purchasedAt: new Date("2026-09-15") },
    });
  }

  console.log(`\nCuenta demo lista (${days} días, ${SOURCES.map((s) => s.source).join(", ")}):`);
  console.log(`  email:      ${email}`);
  console.log(`  contraseña: ${password}`);
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exit(1);
  });
