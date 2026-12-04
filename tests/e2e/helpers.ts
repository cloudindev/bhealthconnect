import { createClient } from "@supabase/supabase-js";
import { PrismaClient } from "@prisma/client";
import type { Page } from "@playwright/test";

export const admin = () =>
  createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false, autoRefreshToken: false } });

let prisma: PrismaClient | null = null;
export const db = () => (prisma ??= new PrismaClient({ datasources: { db: { url: process.env.DIRECT_URL } } }));

export const E2E_DOMAIN = "e2e.biow.test";

/** Crea un usuario confirmado (sin enviar emails) y devuelve sus credenciales. */
export async function createTestUser(tag: string, opts: { onboarded?: boolean; role?: "ADMIN" | "USER"; fullName?: string } = {}) {
  const email = `${tag}-${Date.now()}@${E2E_DOMAIN}`;
  const password = `E2e-${Math.random().toString(36).slice(2)}-9x`;
  const { data, error } = await admin().auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { full_name: opts.fullName ?? "" } });
  if (error || !data.user) throw error ?? new Error("createUser failed");
  if (opts.onboarded || opts.role) {
    await db().profile.update({
      where: { id: data.user.id },
      data: { ...(opts.onboarded ? { onboardedAt: new Date(), fullName: opts.fullName ?? "E2E" } : {}), ...(opts.role ? { role: opts.role } : {}) },
    });
    if (opts.onboarded) await db().consent.create({ data: { profileId: data.user.id, version: "e2e", scopes: ["wearable_data", "research_anonymized"] } });
  }
  return { id: data.user.id, email, password };
}

/** Borra los ficheros del usuario en el bucket privado de pruebas de compra. */
async function removeUserFiles(userId: string) {
  const bucket = admin().storage.from("biow-proofs");
  const { data: dirs } = await bucket.list(userId);
  for (const d of dirs ?? []) {
    const { data: files } = await bucket.list(`${userId}/${d.name}`);
    if (files?.length) await bucket.remove(files.map((f) => `${userId}/${d.name}/${f.name}`));
  }
}

/** Borra los usuarios de prueba (cascada a perfil y datos). */
export async function cleanupTestUsers() {
  const { data } = await admin().auth.admin.listUsers({ perPage: 1000 });
  for (const u of data.users.filter((u) => u.email?.endsWith(`@${E2E_DOMAIN}`))) {
    await db().invite.deleteMany({ where: { profileId: u.id } });
    await removeUserFiles(u.id);
    await admin().auth.admin.deleteUser(u.id);
  }
  await db().invite.deleteMany({ where: { email: { endsWith: `@${E2E_DOMAIN}` } } });
}

export async function login(page: Page, email: string, password: string) {
  await page.goto("/entrar");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Contraseña", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Entrar" }).click();
  await page.waitForURL((url) => !url.pathname.startsWith("/entrar"));
}

/** Crea una invitación con un token conocido (en producción el token solo viaja en el email). */
export async function createTestInvite(email: string, name = "Invitada") {
  const { createHash, randomBytes } = await import("node:crypto");
  const token = randomBytes(32).toString("base64url");
  const tokenHash = createHash("sha256").update(token).digest("hex");
  const invite = await db().invite.create({ data: { email, name, tokenHash, expiresAt: new Date(Date.now() + 7 * 86_400_000) } });
  return { invite, token };
}

/** Conecta una fuente API en modo mock pasando por la pantalla simulada del fabricante. */
export async function connectMockSource(page: Page, source: string) {
  await page.getByRole("button", { name: `Conectar ${source}` }).click();
  await page.waitForURL(/\/connect\/mock-authorize/);
  await page.getByRole("button", { name: "Autorizar" }).click();
  await page.waitForURL(/\/connect\/callback\//);
  await page.getByRole("heading", { name: `${source} conectado` }).waitFor();
  await page.getByRole("link", { name: "Continuar" }).click();
}
