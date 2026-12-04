/**
 * Regenera app/opengraph-image.jpg (vista previa de WhatsApp, redes, etc.) a partir
 * del hero real de la landing. Requiere `pnpm dev` en marcha.
 *   node scripts/og-image.mjs [http://localhost:3000]
 * Oculta menú, botones e indicador de Next; espera a que el reloj muestre "Recuperación".
 */
import { execFileSync } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium } from "@playwright/test";

const base = process.argv[2] ?? "http://localhost:3000";
const dir = mkdtempSync(join(tmpdir(), "og-"));
const raw = join(dir, "raw.png");

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
await page.goto(base);
await page.locator("h1").first().waitFor();
await page.addStyleTag({
  content: `
    nextjs-portal, header nav > ul, header nav > div, header nav > button { display: none !important }
    header > div { background: transparent !important; border-color: transparent !important; box-shadow: none !important; backdrop-filter: none !important }
    section:first-of-type .mt-9.flex { display: none !important }`,
});
await page.waitForTimeout(3800);
// 1,905:1 (1200×630), sin los márgenes laterales del contenedor
await page.screenshot({ path: raw, clip: { x: 110, y: 0, width: 1320, height: 693 } });
await browser.close();

// macOS: sips redimensiona y comprime (JPEG ~120 KB; WhatsApp descarta imágenes grandes)
execFileSync("sips", ["-z", "630", "1200", "-s", "format", "jpeg", "-s", "formatOptions", "85", raw, "--out", "app/opengraph-image.jpg"], { stdio: "ignore" });
console.log("app/opengraph-image.jpg actualizado");
