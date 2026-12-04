import "server-only";
import { db } from "@/lib/db";
import { rookConfig } from "@/lib/rook/config";
import { generateMockHistory } from "@/lib/rook/mock-data";
import { ingestBulk } from "./bulk";

/**
 * Modo mock: al autorizar una fuente simulamos que ROOK entrega los datos previos
 * (como `user_pre_existing_data_delivered`). Días configurables con MOCK_BACKFILL_DAYS.
 */
export async function onMockAuthorized(rookUserId: string, source: string, days = Number(process.env.MOCK_BACKFILL_DAYS ?? 90)): Promise<void> {
  if (!rookConfig().mock || !(days > 0)) return;
  try {
    const profile = await db.profile.findUnique({ where: { rookUserId }, select: { id: true } });
    if (!profile) return;
    const endDate = new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);
    const docs = generateMockHistory({ userId: rookUserId, clientUuid: rookConfig().clientUuid, source, endDate, days });
    await ingestBulk(profile.id, docs, "mock");
  } catch (e) {
    console.warn("[mock] backfill falló", e instanceof Error ? e.message : "error");
  }
}
