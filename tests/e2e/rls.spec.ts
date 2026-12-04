import { createClient } from "@supabase/supabase-js";
import { expect, test } from "@playwright/test";
import { cleanupTestUsers, createTestUser, db } from "./helpers";

/** Segunda barrera: aunque alguien use la publishable key directamente, RLS aísla a cada usuario. */
test.afterAll(async () => {
  await cleanupTestUsers();
});

test("RLS: un usuario no puede leer ni modificar datos de otro", async () => {
  const a = await createTestUser("rls-a", { onboarded: true });
  const b = await createTestUser("rls-b", { onboarded: true });
  await db().connection.create({ data: { profileId: b.id, dataSource: "Garmin", status: "CONNECTED" } });
  await db().dailyMetric.create({
    data: { profileId: b.id, date: new Date("2026-11-01"), pillar: "SLEEP", source: "Garmin", documentVersion: 1, metrics: { sleepTotalMin: 400 }, rawPayloadId: "x" },
  });

  const client = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, { auth: { persistSession: false } });
  const { error: loginError } = await client.auth.signInWithPassword({ email: a.email, password: a.password });
  expect(loginError).toBeNull();

  // Lectura: solo ve lo suyo
  const profiles = await client.from("profiles").select("id");
  expect(profiles.data?.map((p) => p.id)).toEqual([a.id]);
  for (const table of ["connections", "daily_metrics", "consents", "raw_payloads", "health_events", "biow_devices"]) {
    const { data } = await client.from(table).select("profileId").eq("profileId", b.id);
    expect(data ?? [], `tabla ${table}`).toHaveLength(0);
  }
  // Tablas internas: denegadas
  for (const table of ["invites", "audit_logs", "incidents"]) {
    const { data } = await client.from(table).select("id").limit(1);
    expect(data ?? [], `tabla ${table}`).toHaveLength(0);
  }

  // Escritura sobre otro usuario: no afecta a ninguna fila
  const upd = await client.from("connections").update({ nickname: "hack" }).eq("profileId", b.id).select();
  expect(upd.data ?? []).toHaveLength(0);
  const ins = await client.from("daily_metrics").insert({ id: "x1", profileId: a.id, date: "2026-11-02", pillar: "SLEEP", source: "x", documentVersion: 1, metrics: {}, rawPayloadId: "x" });
  expect(ins.error).not.toBeNull();

  // Columnas sensibles del propio perfil: el trigger las protege
  await client.from("profiles").update({ role: "ADMIN", fullName: "Nuevo" }).eq("id", a.id);
  const me = await db().profile.findUniqueOrThrow({ where: { id: a.id } });
  expect(me.role).toBe("USER");
  expect(me.fullName).toBe("Nuevo");
});
