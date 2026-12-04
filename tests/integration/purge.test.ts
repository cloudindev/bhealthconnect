import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { HAS_DB } from "./helpers";

describe.skipIf(!HAS_DB)("retención de raws huérfanos (BD real)", () => {
  let db: typeof import("@/lib/db").db;
  let jobs: typeof import("@/lib/cron/jobs");
  const tag = `purge-${Date.now()}`;

  beforeAll(async () => {
    db = (await import("@/lib/db")).db;
    jobs = await import("@/lib/cron/jobs");
  });
  afterAll(async () => {
    await db?.rawPayload.deleteMany({ where: { rookUserId: tag } });
  });

  it("borra los rechazados de más de 30 días y conserva los recientes", async () => {
    const now = new Date();
    const old = await db.rawPayload.create({ data: { rookUserId: tag, kind: "data", payload: {}, signatureValid: false, error: "invalid_signature", receivedAt: new Date(now.getTime() - 31 * 86_400_000) } });
    const recent = await db.rawPayload.create({ data: { rookUserId: tag, kind: "data", payload: {}, signatureValid: false, error: "invalid_signature", receivedAt: new Date(now.getTime() - 29 * 86_400_000) } });
    expect(await jobs.purgeOrphanRaws(now)).toBeGreaterThanOrEqual(1);
    expect(await db.rawPayload.findUnique({ where: { id: old.id } })).toBeNull();
    expect(await db.rawPayload.findUnique({ where: { id: recent.id } })).not.toBeNull();
  });
});
