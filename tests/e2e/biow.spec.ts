import { expect, test } from "@playwright/test";
import { admin, cleanupTestUsers, createTestUser, db, login } from "./helpers";

test.afterAll(async () => {
  await cleanupTestUsers();
});

// PNG 1×1 como "foto del ticket"
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64");

test("alta de biow con prueba → duplicado bloqueado → admin verifica → desvincular", async ({ browser }) => {
  const serial = `BW${Date.now().toString().slice(-10)}`;
  const user = await createTestUser("biow", { onboarded: true, fullName: "Bea Biow" });
  const other = await createTestUser("biow-dup", { onboarded: true, fullName: "Otra" });
  const boss = await createTestUser("biow-admin", { onboarded: true, role: "ADMIN", fullName: "Admin" });

  // 1) Usuario vincula su biow con foto del ticket
  const u = await (await browser.newContext()).newPage();
  await login(u, user.email, user.password);
  await u.goto("/app/dispositivos?biow=new");
  const dialog = u.getByRole("dialog", { name: "Vincular un biow" });
  await dialog.getByLabel("Número de serie").fill("abc");
  await dialog.getByRole("button", { name: "Vincular biow" }).click();
  await expect(dialog.getByText(/no tiene un formato válido/)).toBeVisible();
  await dialog.getByLabel("Número de serie").fill(serial.toLowerCase());
  await dialog.getByLabel("Modelo (opcional)").fill("biow");
  await dialog.getByLabel("Fecha de compra (opcional)").fill("2026-11-02");
  await dialog.locator('input[type="file"]').setInputFiles({ name: "ticket.png", mimeType: "image/png", buffer: PNG });
  await dialog.getByRole("button", { name: "Vincular biow" }).click();
  await expect(dialog).toBeHidden();
  const card = u.getByRole("article", { name: `biow ${serial}` });
  await expect(card.getByText("Pendiente de verificación")).toBeVisible();

  const device = await db().biowDevice.findUniqueOrThrow({ where: { serialNumber: serial } });
  expect(device.profileId).toBe(user.id);
  expect(device.proofUrl).toMatch(new RegExp(`^${user.id}/${device.id}/.+\\.png$`));
  expect(device.purchasedAt?.toISOString().slice(0, 10)).toBe("2026-11-02");

  // 2) Otra cuenta no puede registrar el mismo nº de serie
  const o = await (await browser.newContext()).newPage();
  await login(o, other.email, other.password);
  await o.goto("/app/dispositivos?biow=new");
  const d2 = o.getByRole("dialog", { name: "Vincular un biow" });
  await d2.getByLabel("Número de serie").fill(serial);
  await d2.getByRole("button", { name: "Vincular biow" }).click();
  await expect(d2.getByText(/ya está registrado en otra cuenta/)).toBeVisible();
  // ni leer la prueba ajena
  expect((await o.request.get(`/app/dispositivos/biow/${device.id}/prueba`, { maxRedirects: 0 })).status()).toBe(404);

  // 3) Admin ve el intento duplicado, abre la prueba y verifica
  const a = await (await browser.newContext()).newPage();
  await login(a, boss.email, boss.password);
  // las páginas del panel renderizan (layout con navegación)
  await a.goto("/admin/invitaciones");
  await expect(a.getByRole("heading", { name: "Invitaciones", level: 1 })).toBeVisible();
  await a.goto(`/admin/biow?q=${serial}`);
  await expect(a.getByRole("table").getByText(serial, { exact: true })).toBeVisible();
  await expect(a.getByRole("region", { name: "Posibles duplicados" }).getByText(other.email)).toBeVisible();
  const proof = await a.request.get(`/app/dispositivos/biow/${device.id}/prueba`, { maxRedirects: 0 });
  expect(proof.status()).toBe(307);
  expect(proof.headers()["location"]).toContain("/storage/v1/object/sign/biow-proofs/");
  await a.getByRole("button", { name: `Verificar ${serial}` }).click();
  await expect(a.getByRole("row", { name: new RegExp(serial) }).getByText("Verificado")).toBeVisible();
  const verified = await db().biowDevice.findUniqueOrThrow({ where: { id: device.id } });
  expect(verified.status).toBe("ACTIVE");
  expect(verified.verifiedById).toBe(boss.id);

  // CSV
  const csv = await a.request.get("/admin/biow/export");
  expect(csv.headers()["content-type"]).toContain("text/csv");
  expect(await csv.text()).toContain(`${serial},ACTIVE,biow`);
  // un usuario normal no puede exportar
  expect((await u.request.get("/admin/biow/export")).status()).toBe(403);

  // 4) El usuario lo ve verificado, lo edita y lo desvincula (se borra la prueba)
  await u.reload();
  await expect(card.getByText("Verificado")).toBeVisible();
  await card.getByRole("button", { name: `Opciones de ${serial}` }).click();
  await u.getByRole("menuitem", { name: "Editar" }).click();
  const edit = u.getByRole("dialog", { name: "Editar biow" });
  await edit.getByLabel("Nombre (opcional)").fill("Casa");
  await edit.getByRole("button", { name: "Guardar cambios" }).click();
  await expect(edit).toBeHidden();
  await expect(card.getByRole("heading", { name: "Casa" })).toBeVisible();

  await card.getByRole("button", { name: `Opciones de ${serial}` }).click();
  await u.getByRole("menuitem", { name: "Desvincular" }).click();
  await u.getByRole("dialog").getByRole("button", { name: "Desvincular" }).click();
  await expect.poll(async () => (await db().biowDevice.findUniqueOrThrow({ where: { id: device.id } })).status).toBe("UNLINKED");
  await expect(u.getByText(serial)).toHaveCount(0);
  const unlinked = await db().biowDevice.findUniqueOrThrow({ where: { id: device.id } });
  expect(unlinked.proofUrl).toBeNull();
  const { data: left } = await admin().storage.from("biow-proofs").list(`${user.id}/${device.id}`);
  expect(left ?? []).toHaveLength(0);
});

test("onboarding: paso biow vincula y termina", async ({ page }) => {
  const user = await createTestUser("biow-onb", { fullName: "Onb" });
  await db().profile.update({ where: { id: user.id }, data: { fullName: "Onb" } });
  await db().consent.create({ data: { profileId: user.id, version: "e2e", scopes: ["wearable_data"] } });
  await login(page, user.email, user.password);
  await page.goto("/app/onboarding?step=4");
  const serial = `ON${Date.now().toString().slice(-10)}`;
  await page.getByLabel("Número de serie").fill(serial);
  await page.getByRole("button", { name: "Vincular y terminar" }).click();
  await page.waitForURL(/step=5/);
  const d = await db().biowDevice.findUniqueOrThrow({ where: { serialNumber: serial } });
  expect(d.status).toBe("PENDING_VERIFICATION");
  expect((await db().profile.findUniqueOrThrow({ where: { id: user.id } })).onboardedAt).not.toBeNull();
});
