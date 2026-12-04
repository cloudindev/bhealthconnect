import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createUser, deleteUser, HAS_DB } from "./helpers";

describe.skipIf(!HAS_DB)("eliminar un dispositivo (BD real, ROOK mock)", () => {
  let user: { id: string; email: string };
  let rookUserId: string;
  let db: typeof import("@/lib/db").db;
  let mock: typeof import("@/lib/rook/mock");
  let conns: typeof import("@/lib/connections");

  beforeAll(async () => {
    process.env.ROOK_MOCK = "true";
    db = (await import("@/lib/db")).db;
    mock = await import("@/lib/rook/mock");
    conns = await import("@/lib/connections");
    user = await createUser("rm");
    rookUserId = (await db.profile.findUniqueOrThrow({ where: { id: user.id } })).rookUserId;
  });
  afterAll(async () => {
    if (user) await deleteUser(user.id);
  });

  it("revoca, borra la conexión y solo los datos de esa fuente", async () => {
    mock.mockAuthorize(rookUserId, "Apple Health");
    mock.mockAuthorize(rookUserId, "Oura");
    const apple = await db.connection.create({ data: { profileId: user.id, dataSource: "Apple Health", status: "CONNECTED" } });
    await db.connection.create({ data: { profileId: user.id, dataSource: "Oura", status: "CONNECTED" } });
    const raw = (source: string) => db.rawPayload.create({ data: { profileId: user.id, rookUserId, kind: "data", source, payload: {}, signatureValid: true } });
    const rA = await raw("Apple Health");
    await raw("apple_health");
    const rO = await raw("Oura");
    const metric = (source: string, rawPayloadId: string) =>
      db.dailyMetric.create({ data: { profileId: user.id, date: new Date("2026-11-01"), pillar: "SLEEP", source, documentVersion: 1, metrics: {}, rawPayloadId } });
    await metric("Apple Health", rA.id);
    await metric("Oura", rO.id);
    await db.incident.create({ data: { profileId: user.id, dataSource: "Apple Health", action: "user_data_sync_stalled", severity: "WARN", message: "x" } });

    await conns.removeConnection({ id: user.id, rookUserId }, apple.id);

    expect(await db.connection.findUnique({ where: { id: apple.id } })).toBeNull();
    expect(await db.rawPayload.count({ where: { profileId: user.id, source: { in: ["Apple Health", "apple_health"] } } })).toBe(0);
    expect(await db.dailyMetric.count({ where: { profileId: user.id, source: "Apple Health" } })).toBe(0);
    expect(await db.incident.count({ where: { profileId: user.id, dataSource: "Apple Health" } })).toBe(0);
    // Oura intacto
    expect(await db.connection.count({ where: { profileId: user.id, dataSource: "Oura" } })).toBe(1);
    expect(await db.dailyMetric.count({ where: { profileId: user.id, source: "Oura" } })).toBe(1);
    const authorized = (await mock.mockRook.getAuthorizedSources(rookUserId)).filter((s) => s.authorized).map((s) => s.data_source);
    expect(authorized).toEqual(["Oura"]);
    expect(await db.auditLog.count({ where: { actorId: user.id, action: "connection.removed" } })).toBe(1);
  });
});
