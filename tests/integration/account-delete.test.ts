import { createClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createUser, deleteUser, HAS_DB } from "./helpers";

const storage = () =>
  createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false, autoRefreshToken: false } }).storage.from("biow-proofs");

describe.skipIf(!HAS_DB)("eliminar cuenta (BD real, ROOK mock)", () => {
  let user: { id: string; email: string };
  let rookUserId: string;
  let db: typeof import("@/lib/db").db;
  let mock: typeof import("@/lib/rook/mock");
  let del: typeof import("@/lib/account/delete");
  let done = false;

  beforeAll(async () => {
    process.env.ROOK_MOCK = "true";
    delete process.env.RESEND_API_KEY; // no enviar emails reales
    db = (await import("@/lib/db")).db;
    mock = await import("@/lib/rook/mock");
    del = await import("@/lib/account/delete");
    user = await createUser("del");
    rookUserId = (await db.profile.findUniqueOrThrow({ where: { id: user.id } })).rookUserId;
  });

  afterAll(async () => {
    if (user && !done) {
      await db.rawPayload.deleteMany({ where: { rookUserId } });
      await deleteUser(user.id);
    }
  });

  it("revoca todas las fuentes en ROOK y borra datos, archivos y la identidad", async () => {
    // Estado previo: dos fuentes autorizadas en ROOK, datos, un biow con prueba, una invitación
    mock.mockAuthorize(rookUserId, "Oura");
    mock.mockAuthorize(rookUserId, "Garmin");
    await db.connection.createMany({
      data: [
        { profileId: user.id, dataSource: "Oura", status: "CONNECTED" },
        { profileId: user.id, dataSource: "Garmin", status: "CONNECTED" },
      ],
    });
    const raw = await db.rawPayload.create({ data: { profileId: user.id, rookUserId, kind: "data", payload: { x: 1 }, signatureValid: true } });
    const orphan = await db.rawPayload.create({ data: { profileId: null, rookUserId, kind: "data", payload: { x: 2 }, signatureValid: false, error: "invalid_signature" } });
    await db.dailyMetric.create({ data: { profileId: user.id, date: new Date("2026-11-01"), pillar: "SLEEP", source: "Oura", documentVersion: 1, metrics: { sleepDurationSec: 25000 }, rawPayloadId: raw.id } });
    const path = `${user.id}/dev1/ticket.png`;
    const up = await storage().upload(path, Buffer.from("png"), { contentType: "image/png" });
    expect(up.error).toBeNull();
    await db.biowDevice.create({ data: { profileId: user.id, serialNumber: `DEL${Date.now().toString().slice(-8)}`, proofUrl: path } });
    await db.invite.create({ data: { email: user.email, tokenHash: `del-${Date.now()}`, expiresAt: new Date(Date.now() + 86_400_000) } });

    const r = await del.deleteAccount(user.id, null, "user");
    done = true;

    expect(r.revoked.sort()).toEqual(["Garmin", "Oura"]);
    expect(r.failed).toEqual([]);
    expect(r.files).toBe(1);
    const sources = await mock.mockRook.getAuthorizedSources(rookUserId);
    expect(sources.filter((s) => s.authorized)).toEqual([]);

    expect(await db.profile.findUnique({ where: { id: user.id } })).toBeNull();
    expect(await db.connection.count({ where: { profileId: user.id } })).toBe(0);
    expect(await db.dailyMetric.count({ where: { profileId: user.id } })).toBe(0);
    expect(await db.biowDevice.count({ where: { profileId: user.id } })).toBe(0);
    expect(await db.rawPayload.count({ where: { id: { in: [raw.id, orphan.id] } } })).toBe(0);
    expect(await db.invite.count({ where: { email: user.email } })).toBe(0);
    const { data: left } = await storage().list(`${user.id}/dev1`);
    expect(left ?? []).toHaveLength(0);

    const audit = await db.auditLog.findFirst({ where: { action: "account.deleted", target: user.id } });
    expect(audit?.meta).toMatchObject({ reason: "user", rookFailed: [] });
    // El audit no guarda email ni datos de salud
    expect(JSON.stringify(audit?.meta)).not.toContain(user.email);
  });
});
