import { expect, test } from "@playwright/test";
import { cleanupTestUsers, connectMockSource, createTestInvite, createTestUser, db, E2E_DOMAIN, login } from "./helpers";

test.afterAll(async () => {
  await cleanupTestUsers();
});

test("una cuenta con 3 wearables conectados (mock)", async ({ page }) => {
  const u = await createTestUser("multi", { onboarded: true, fullName: "Multi Wear" });
  await login(page, u.email, u.password);
  await page.goto("/app/dispositivos");

  for (const source of ["Garmin", "Oura", "Withings"]) {
    await connectMockSource(page, source);
    await expect(page).toHaveURL(/\/app\/dispositivos/);
  }

  const conns = await db().connection.findMany({ where: { profileId: u.id, status: "CONNECTED" } });
  expect(conns.map((c) => c.dataSource).sort()).toEqual(["Garmin", "Oura", "Withings"]);
  await expect(page.getByRole("region", { name: "Mis wearables" }).getByText("Conectado", { exact: true })).toHaveCount(3);

  // Marcar como principal y desconectar
  await page.getByRole("button", { name: "Acciones de Oura" }).click();
  await page.getByRole("menuitem", { name: "Marcar como principal" }).click();
  await expect(page.getByText("Principal", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Acciones de Withings" }).click();
  await page.getByRole("menuitem", { name: "Desconectar" }).click();
  await page.getByRole("button", { name: "Desconectar" }).click();
  await expect.poll(async () => (await db().connection.findFirst({ where: { profileId: u.id, dataSource: "Withings" } }))?.status).toBe("DISCONNECTED");
  expect((await db().connection.findFirst({ where: { profileId: u.id, dataSource: "Oura" } }))?.isPrimary).toBe(true);
});

test("invitación por email → /connect/[token] → consentimiento → conexión", async ({ page, request }) => {
  // La API exige la API key
  const denied = await request.post("/api/v1/invites", { data: { email: `api@${E2E_DOMAIN}` } });
  expect(denied.status()).toBe(401);
  const ok = await request.post("/api/v1/invites", {
    data: { email: `api-${Date.now()}@${E2E_DOMAIN}`, name: "Desde API" },
    headers: { authorization: `Bearer ${process.env.INVITES_API_KEY}` },
  });
  expect(ok.status()).toBe(201);
  expect((await ok.json()).results[0].status).toBe("PENDING");

  const email = `invite-${Date.now()}@${E2E_DOMAIN}`;
  const { invite, token } = await createTestInvite(email, "Lucía Pérez");

  await page.goto(`/connect/${token}`);
  await expect(page.getByRole("heading", { name: /Hola Lucía/ })).toBeVisible();
  // Sin el consentimiento (a) no se puede continuar
  await page.getByRole("button", { name: "Aceptar y continuar" }).click();
  await expect(page.getByText(/necesitamos el consentimiento de tratamiento/)).toBeVisible();
  await page.getByRole("checkbox").first().click();
  await page.getByRole("button", { name: "Aceptar y continuar" }).click();

  await expect(page.getByRole("heading", { name: "Elige tus dispositivos" })).toBeVisible();
  await connectMockSource(page, "Polar");
  await expect(page).toHaveURL(new RegExp(`/connect/${token}`));
  await page.getByRole("link", { name: "He terminado" }).click();
  await expect(page.getByRole("heading", { name: /Listo, Lucía/ })).toBeVisible();
  await expect(page.getByRole("button", { name: "Crear contraseña" })).toBeVisible();

  const updated = await db().invite.findUniqueOrThrow({ where: { id: invite.id } });
  expect(updated.status).toBe("CONNECTED");
  expect(updated.openedAt).not.toBeNull();
  const profile = await db().profile.findUniqueOrThrow({ where: { email } });
  expect(await db().connection.count({ where: { profileId: profile.id, status: "CONNECTED", dataSource: "Polar" } })).toBe(1);

  // Token reutilizable hasta caducar; un token inventado no sirve
  await page.goto(`/connect/${token}`);
  await expect(page.getByRole("heading", { name: "Elige tus dispositivos" })).toBeVisible();
  await page.goto(`/connect/${"x".repeat(43)}`);
  await expect(page.getByRole("heading", { name: "Enlace no válido" })).toBeVisible();
});
