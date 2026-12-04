/**
 * Comprobación de credenciales contra ROOK (sección 1): debe responder 200 o un 4xx
 * de usuario, nunca 401. Ignora ROOK_MOCK. Uso: pnpm rook:check [user_id]
 */
import { rookConfig } from "@/lib/rook/config";
import { RookError, rookFetch } from "@/lib/rook/http";

async function main() {
  const cfg = rookConfig();
  const userId = process.argv[2] ?? "test-biow-001";
  console.log(`ROOK ${cfg.env} → ${cfg.baseUrl}`);
  try {
    const r = await rookFetch(`/api/v2/user_id/${encodeURIComponent(userId)}/data_sources/authorized`, { retries: 1 });
    console.log(`OK ${r.status}: credenciales válidas`);
  } catch (e) {
    if (e instanceof RookError && e.status === 401) {
      console.error("401: credenciales de ROOK inválidas");
      process.exit(1);
    }
    if (e instanceof RookError && e.status >= 400 && e.status < 500) {
      console.log(`OK ${e.status} (error de usuario, no de credenciales)`);
      return;
    }
    throw e;
  }
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
