/**
 * Prueba real contra ROOK (sandbox por defecto) con un usuario desechable: ignora ROOK_MOCK.
 * Recorre las llamadas del cliente y valida las respuestas con los esquemas Zod.
 * No envía datos personales: solo un user_id aleatorio. Uso: pnpm rook:smoke
 */
import { randomUUID } from "node:crypto";

process.env.ROOK_MOCK = "false";

async function main() {
  const { rookConfig, AUTHORIZER_SOURCES } = await import("@/lib/rook/config");
  const rook = await import("@/lib/rook/client");
  const cfg = rookConfig();
  if (cfg.env !== "sandbox" && !process.argv.includes("--allow-production")) throw new Error("Solo en sandbox (usa --allow-production para forzarlo)");
  const user = randomUUID(); // mismo formato que Profile.rookUserId
  const today = new Date().toISOString().slice(0, 10);
  const results: [string, string][] = [];
  const step = async (name: string, fn: () => Promise<string>) => {
    try {
      results.push([name, `OK ${await fn()}`]);
    } catch (e) {
      const status = (e as { status?: number }).status;
      const body = (e as { body?: unknown }).body;
      results.push([name, `FALLO ${status ?? ""} ${body ? JSON.stringify(body).slice(0, 300) : e instanceof Error ? e.message.slice(0, 120) : ""}`.trim()]);
    }
  };

  console.log(`ROOK ${cfg.env} → ${cfg.baseUrl} · usuario de prueba ${user.slice(0, 8)}…`);
  await step("data_sources/authorized", async () => `${(await rook.getAuthorizedSources(user)).length} fuentes`);
  await step("time_zone", async () => (await rook.setTimeZone(user, "Europe/Madrid", "+01:00"), "fijada"));
  for (const s of AUTHORIZER_SOURCES.filter((x) => x !== "Whoop" && x !== "Dexcom")) {
    await step(`authorizer ${s}`, async () => {
      const r = await rook.getAuthorizer(user, s, "https://example.com/connect/callback");
      if (r.authorized) return "ya autorizado";
      return r.authorization_url ? `authorization_url (${new URL(r.authorization_url).host})` : "sin URL";
    });
  }
  // El cortafuegos de ROOK responde 403 si tyc_url/support_url son localhost: probar con NEXT_PUBLIC_APP_URL pública
  await step("binding ROOK App", async () => {
    const b = await rook.createAppBinding(user);
    return b.universal_link ? "QR + universal link" : "respuesta sin link";
  });
  await step("summary sleep (sin datos)", async () => ((await rook.getSummary("sleep", user, today)) ? "documento" : "204 sin datos"));
  await step("events heart_rate (sin datos)", async () => ((await rook.getEvents("physical", "heart_rate", user, today)) ? "documento" : "204 sin datos"));
  await step("revoke Oura", async () => (await rook.revokeSource(user, "Oura"), "revocada"));

  for (const [name, r] of results) console.log(`${r.startsWith("OK") ? "✓" : "✗"} ${name.padEnd(30)} ${r}`);
  if (results.some(([, r]) => !r.startsWith("OK"))) process.exitCode = 1;
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
