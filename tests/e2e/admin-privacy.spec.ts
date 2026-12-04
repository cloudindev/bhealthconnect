import { expect, test } from "@playwright/test";
import { cleanupTestUsers, createTestUser, db, login } from "./helpers";

test.afterAll(async () => {
  await cleanupTestUsers();
});

test("un usuario normal no entra en /admin", async ({ page }) => {
  const user = await createTestUser("noadmin", { onboarded: true });
  await login(page, user.email, user.password);
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/app$/);
});

test("admin: secciones, rol, desactivar y panel en solo lectura (auditado)", async ({ browser }) => {
  const boss = await createTestUser("boss", { onboarded: true, role: "ADMIN", fullName: "Admin" });
  const user = await createTestUser("target", { onboarded: true, fullName: "Tina Target" });
  const a = await (await browser.newContext()).newPage();
  await login(a, boss.email, boss.password);

  for (const [path, heading] of [
    ["/admin", "Resumen"],
    ["/admin/usuarios", "Usuarios"],
    ["/admin/incidencias", "Incidencias"],
    ["/admin/integracion", "Integración"],
    ["/admin/analitica", "Analítica"],
    ["/admin/auditoria", "Auditoría"],
  ] as const) {
    const res = await a.goto(path);
    expect(res?.status(), path).toBe(200);
    await expect(a.getByRole("heading", { level: 1, name: heading })).toBeVisible();
  }

  await a.goto(`/admin/usuarios/${user.id}`);
  await a.getByRole("button", { name: "Hacer admin" }).click();
  await expect(a.getByRole("button", { name: "Quitar admin" })).toBeVisible();
  expect((await db().profile.findUniqueOrThrow({ where: { id: user.id } })).role).toBe("ADMIN");
  await a.getByRole("button", { name: "Quitar admin" }).click();
  await expect(a.getByRole("button", { name: "Hacer admin" })).toBeVisible();

  await a.getByRole("link", { name: /Ver panel/ }).click();
  await expect(a).toHaveURL(new RegExp(`/admin/usuarios/${user.id}/panel`));
  await expect(a.getByText(/solo lectura/i).first()).toBeVisible();
  await expect.poll(() => db().auditLog.count({ where: { actorId: boss.id, action: "admin.viewed_dashboard", target: user.id } })).toBeGreaterThan(0);

  await a.goto(`/admin/usuarios/${user.id}`);
  await a.getByRole("button", { name: "Desactivar" }).click();
  await expect(a.getByRole("button", { name: "Reactivar" })).toBeVisible();
  const u = await (await browser.newContext()).newPage();
  await u.goto("/entrar");
  await u.getByLabel("Email").fill(user.email);
  await u.getByLabel("Contraseña", { exact: true }).fill(user.password);
  await u.getByRole("button", { name: "Entrar" }).click();
  await expect(u).toHaveURL(/\/entrar/);
  await expect(u.getByRole("alert")).toBeVisible();

  await a.getByRole("button", { name: "Reactivar" }).click();
  await expect(a.getByRole("button", { name: "Desactivar" })).toBeVisible();
  await login(u, user.email, user.password);
  await expect(u).toHaveURL(/\/app/);
});

test("privacidad: exportar datos y eliminar la cuenta", async ({ page }) => {
  const user = await createTestUser("gdpr", { onboarded: true, fullName: "Gina GDPR" });
  await login(page, user.email, user.password);
  await page.goto("/app/privacidad");

  const download = page.waitForEvent("download");
  await page.getByRole("link", { name: /Descargar ZIP/ }).click();
  const file = await download;
  expect(file.suggestedFilename()).toMatch(/\.zip$/);

  await page.getByRole("button", { name: "Eliminar mi cuenta" }).click();
  const dialog = page.getByRole("dialog", { name: "Eliminar tu cuenta" });
  const confirm = dialog.getByRole("button", { name: "Eliminar definitivamente" });
  await expect(confirm).toBeDisabled();
  await dialog.getByLabel("Escribe ELIMINAR para confirmar").fill("eliminar");
  await confirm.click();
  await page.waitForURL(/cuenta=eliminada/);
  await expect(page.getByText(/cuenta se ha eliminado/i)).toBeVisible();
  expect(await db().profile.findUnique({ where: { id: user.id } })).toBeNull();
});
