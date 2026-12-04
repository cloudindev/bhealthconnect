import { expect, test } from "@playwright/test";
import { cleanupTestUsers, createTestUser, db, login } from "./helpers";

test.afterAll(async () => {
  await cleanupTestUsers();
});

test("registro: validación en línea sin enviar nada", async ({ page }) => {
  await page.goto("/registro");
  await page.getByRole("button", { name: "Crear cuenta" }).click();
  await expect(page.getByText("Indica tu nombre")).toBeVisible();
  await expect(page.getByText("Introduce un email válido")).toBeVisible();
  await expect(page.getByText("Debes aceptar los términos")).toBeVisible();
});

test("rutas privadas redirigen a /entrar", async ({ page }) => {
  await page.goto("/app/sueno");
  await expect(page).toHaveURL(/\/entrar\?next=%2Fapp%2Fsueno/);
});

test("login → onboarding completo → panel", async ({ page }) => {
  const u = await createTestUser("onb");
  await login(page, u.email, u.password);
  await expect(page).toHaveURL(/\/app\/onboarding/);

  // 0. Bienvenida
  await expect(page.getByRole("heading", { name: /Vamos a preparar tu panel/ })).toBeVisible();
  await page.getByRole("link", { name: /Empezar/ }).click();

  // 1. Perfil (con la figura del holograma)
  await page.getByLabel("¿Cómo te llamas?").fill("Ana Prueba");
  await page.getByRole("radio", { name: "Mujer" }).click();
  await expect(page.getByRole("radio", { name: "Mujer" })).toHaveAttribute("aria-checked", "true");
  await page.getByLabel("Zona horaria").selectOption("Europe/Madrid");
  await page.getByRole("button", { name: "Continuar" }).click();

  // 2. Consentimiento: nada premarcado
  await expect(page.getByRole("heading", { name: "Tú decides qué hacemos con tus datos" })).toBeVisible();
  const boxes = page.getByRole("checkbox");
  await expect(boxes).toHaveCount(3);
  for (const b of await boxes.all()) await expect(b).not.toBeChecked();
  await boxes.nth(0).click();
  await boxes.nth(2).click();
  await page.getByRole("button", { name: "Aceptar y continuar" }).click();

  // 3. Wearables
  await expect(page.getByRole("heading", { name: "Conecta tus wearables" })).toBeVisible();
  await page.getByRole("link", { name: "Saltar por ahora" }).click();

  // 4. biow → más tarde
  await expect(page.getByRole("heading", { name: "Vincula tu biow" })).toBeVisible();
  await page.getByRole("button", { name: "Lo haré más tarde" }).click();

  await expect(page.getByRole("heading", { name: /Todo listo, Ana/ })).toBeVisible();
  await expect(page.getByText("Ningún wearable todavía")).toBeVisible();
  await page.getByRole("link", { name: "Ir a mi panel" }).click();
  await expect(page).toHaveURL(/\/app$/);

  const consent = await db().consent.findFirst({ where: { profileId: u.id, withdrawnAt: null } });
  expect(consent?.scopes).toEqual(["wearable_data", "marketing"]);
  expect(consent?.userAgent).toBeTruthy();
});
