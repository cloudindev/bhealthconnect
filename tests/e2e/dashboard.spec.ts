import { execFileSync } from "node:child_process";
import { expect, test } from "@playwright/test";
import { cleanupTestUsers, db, E2E_DOMAIN, login } from "./helpers";

test.afterAll(async () => {
  await cleanupTestUsers();
});

test("panel con 90 días de varios wearables: KPIs, selector de fuente, páginas y exportación", async ({ page }) => {
  const email = `dash-${Date.now()}@${E2E_DOMAIN}`;
  const password = `E2e-${Math.random().toString(36).slice(2)}-9x`;
  // Misma cuenta que pnpm db:seed (Oura principal, Garmin y Withings; 90 días)
  execFileSync("pnpm", ["-s", "db:seed", "--email", email, "--password", password, "--days", "90"], { stdio: "pipe", timeout: 120_000 });
  const profile = await db().profile.findUniqueOrThrow({ where: { email } });
  const sources = await db().dailyMetric.groupBy({ by: ["source"], where: { profileId: profile.id }, _count: true });
  expect(sources.map((s) => s.source).sort()).toEqual(["Garmin", "Oura", "Withings"]);
  expect(await db().dailyMetric.count({ where: { profileId: profile.id, source: "Oura", pillar: "SLEEP" } })).toBe(90);

  await login(page, email, password);
  await page.goto("/app?range=30");
  const kpis = page.getByRole("link", { name: /^Pasos/ });
  await expect(kpis).toBeVisible();
  const combined = await kpis.innerText();
  await expect(page.getByRole("region", { name: "Tu evolución" })).toBeVisible();

  // Selector de fuente: cambia la URL y los valores
  await page.getByRole("combobox", { name: "Fuente de datos" }).click();
  await page.getByRole("option", { name: "Garmin" }).click();
  await expect(page).toHaveURL(/source=Garmin/);
  await expect.poll(async () => page.getByRole("link", { name: /^Pasos/ }).innerText()).not.toBe(combined);
  await expect(page.getByText("de Garmin")).toBeVisible();

  // Withings no tiene actividad: la página lo dice en vez de pintar vacío
  await page.goto("/app/actividad?source=Withings");
  await expect(page.getByText("Aún no hay datos de actividad")).toBeVisible();

  // Rango de 7 días
  await page.goto("/app/sueno?range=7");
  await expect(page.getByRole("button", { name: "7 d" })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("region", { name: "Fases del sueño" })).toBeVisible();

  await page.goto("/app/corazon");
  await expect(page.getByRole("region", { name: "FC a lo largo del día" })).toBeVisible();
  await page.goto("/app/evolucion?range=90");
  await expect(page.getByRole("region", { name: "Comparativa de periodos" }).getByRole("row", { name: /HRV/ })).toBeVisible();
  await expect(page.getByText("Información de bienestar, no sustituye consejo médico.")).toBeVisible();

  // Datos en bruto: visor JSON y exportación
  await page.goto("/app/datos?source=Oura&type=sleep_summary");
  await expect(page.getByText(/^90 registros/)).toBeVisible();
  await page.getByRole("button", { name: "JSON" }).first().click();
  await expect(page.locator("pre").first()).toContainText('"data_structure": "sleep_summary"');
  const csv = await page.request.get("/app/datos/export?format=csv");
  expect((await csv.text()).split("\r\n")[0]).toContain("fecha,pilar,fuente");
  const other = await page.request.get(`/app/datos/raw/does-not-exist`);
  expect(other.status()).toBe(404);

  // Ajustes: fuente preferida por métrica
  await page.goto("/app/ajustes");
  await page.getByLabel("Pasos").selectOption("Garmin");
  await page.getByRole("button", { name: "Guardar preferencias" }).click();
  await expect.poll(async () => (await db().profile.findUniqueOrThrow({ where: { id: profile.id } })).sourcePreferences).toMatchObject({ steps: "Garmin" });
});
