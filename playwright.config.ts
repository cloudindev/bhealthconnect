import { defineConfig, devices } from "@playwright/test";
import { config } from "dotenv";

config({ path: ".env.local", quiet: true });

const baseURL = process.env.E2E_BASE_URL ?? process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3333";

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  timeout: 60_000,
  reporter: [["list"], ["html", { open: "never" }]],
  use: { baseURL, trace: "retain-on-failure", locale: "es-ES", timezoneId: "Europe/Madrid" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"], viewport: { width: 1360, height: 900 } } }],
  // Si E2E_START=1 levanta el servidor; si no, usa el que esté corriendo en baseURL
  webServer: process.env.E2E_START ? { command: "pnpm dev -p 3333", url: baseURL, reuseExistingServer: true, timeout: 120_000 } : undefined,
});
