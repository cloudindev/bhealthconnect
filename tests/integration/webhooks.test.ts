import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { createUser, deleteUser, HAS_DB } from "./helpers";

// after() ejecuta el trabajo en segundo plano: en tests lo esperamos explícitamente
const pending = vi.hoisted(() => [] as Promise<unknown>[]);
vi.mock("next/server", async (orig) => ({ ...(await orig<typeof import("next/server")>()), after: (fn: () => unknown) => void pending.push(Promise.resolve().then(fn)) }));
const flush = async () => {
  while (pending.length) await pending.shift();
};

const KEY = "itest-signing-key";

describe.skipIf(!HAS_DB)("webhooks de ROOK (BD real)", () => {
  let user: { id: string; email: string };
  let rookUserId: string;
  let clientUuid: string;
  let mod: typeof import("@/lib/webhooks/handle");
  let db: typeof import("@/lib/db").db;
  let mock: typeof import("@/lib/rook/mock-data");
  let sig: typeof import("@/lib/rook/signature");

  beforeAll(async () => {
    process.env.ROOK_WEBHOOK_SIGNING_KEY = KEY;
    process.env.ROOK_ENV = "sandbox";
    clientUuid = process.env.ROOK_CLIENT_UUID!;
    mod = await import("@/lib/webhooks/handle");
    db = (await import("@/lib/db")).db;
    mock = await import("@/lib/rook/mock-data");
    sig = await import("@/lib/rook/signature");
    user = await createUser("wh");
    rookUserId = (await db.profile.findUniqueOrThrow({ where: { id: user.id } })).rookUserId;
  });

  afterAll(async () => {
    if (!user) return;
    await db.rawPayload.deleteMany({ where: { OR: [{ profileId: user.id }, { rookUserId }] } });
    await deleteUser(user.id);
  });

  const post = (kind: "data" | "notification", body: Record<string, unknown>, opts: { hash?: string | null; sign?: boolean } = {}) => {
    const parts = kind === "data" ? sig.dataParts(body) : sig.notificationParts(body);
    const hash = opts.hash !== undefined ? opts.hash : sig.computeRookHash(KEY, parts);
    return mod.handleRookWebhook(
      new Request(`http://localhost/api/webhooks/rook/${kind === "data" ? "data" : "notifications"}`, {
        method: "POST",
        headers: { "content-type": "application/json", "x-forwarded-for": "203.0.113.7", ...(hash ? { "x-rook-hash": hash } : {}) },
        body: JSON.stringify(body),
      }),
      kind,
    );
  };
  const sleepDoc = (version: number, date = "2026-11-20", source = "Oura") =>
    mock.mockSleepSummary({ userId: rookUserId, clientUuid, source, date, dayIndex: version, documentVersion: version });
  const metric = () => db.dailyMetric.findMany({ where: { profileId: user.id, pillar: "SLEEP", source: "Oura" } });

  it("un payload firmado se guarda en raw y se normaliza", async () => {
    const res = await post("data", sleepDoc(1));
    expect(res.status).toBe(200);
    await flush();
    const rows = await metric();
    expect(rows).toHaveLength(1);
    expect(rows[0].documentVersion).toBe(1);
    expect(rows[0].date.toISOString().slice(0, 10)).toBe("2026-11-20");
    expect((rows[0].metrics as Record<string, number>).sleepTotalMin).toBeGreaterThan(0);
    const raw = await db.rawPayload.findFirstOrThrow({ where: { profileId: user.id, kind: "data" } });
    expect(raw).toMatchObject({ signatureValid: true, dataStructure: "sleep_summary", documentVersion: 1, error: null });
    expect(raw.processedAt).not.toBeNull();
    // La conexión se crea/actualiza al llegar datos
    const conn = await db.connection.findUniqueOrThrow({ where: { profileId_dataSource: { profileId: user.id, dataSource: "Oura" } } });
    expect(conn.status).toBe("CONNECTED");
    expect(conn.lastDataAt).not.toBeNull();
  });

  it("un payload repetido no duplica (pero el raw se conserva)", async () => {
    expect((await post("data", sleepDoc(1))).status).toBe(200);
    await flush();
    expect(await metric()).toHaveLength(1);
    expect(await db.rawPayload.count({ where: { profileId: user.id, kind: "data" } })).toBe(2);
  });

  it("una versión mayor actualiza y una menor no pisa", async () => {
    const before = (await metric())[0].metrics as Record<string, number>;
    await post("data", sleepDoc(3));
    await flush();
    let rows = await metric();
    expect(rows).toHaveLength(1);
    expect(rows[0].documentVersion).toBe(3);
    const v3 = rows[0].metrics as Record<string, number>;
    expect(v3).not.toEqual(before);
    await post("data", sleepDoc(2));
    await flush();
    rows = await metric();
    expect(rows[0].documentVersion).toBe(3);
    expect(rows[0].metrics).toEqual(v3);
  });

  it("firma inválida → 401 y queda registrado", async () => {
    const doc = sleepDoc(9, "2026-11-21");
    const res = await post("data", doc, { hash: "0".repeat(64) });
    expect(res.status).toBe(401);
    expect(await post("data", doc, { hash: null }).then((r) => r.status)).toBe(401);
    const rejected = await db.rawPayload.findMany({ where: { rookUserId, signatureValid: false } });
    expect(rejected.map((r) => r.error).sort()).toEqual(["invalid_signature", "missing_signature"]);
    expect(rejected.every((r) => r.profileId === null && r.processedAt === null)).toBe(true);
    expect(await db.dailyMetric.count({ where: { profileId: user.id, date: new Date("2026-11-21") } })).toBe(0);
  });

  it("client_uuid ajeno → 401; usuario desconocido → 200 sin datos de salud", async () => {
    const foreign = { ...sleepDoc(1), client_uuid: "00000000-0000-4000-8000-000000000000" };
    expect((await post("data", foreign)).status).toBe(401);
    const ghostId = `ghost-${Date.now()}`;
    const ghost = mock.mockSleepSummary({ userId: ghostId, clientUuid, source: "Oura", date: "2026-11-20", dayIndex: 0 });
    const res = await post("data", ghost);
    expect(res.status).toBe(200);
    const raw = await db.rawPayload.findFirstOrThrow({ where: { rookUserId: ghostId } });
    expect(raw).toMatchObject({ profileId: null, error: "unknown_user", payload: { redacted: true, data_structure: "sleep_summary", action: null } });
    await db.rawPayload.deleteMany({ where: { rookUserId: ghostId } });
  });

  it("JSON inválido → 400; payload > 16 MB → 413", async () => {
    const bad = await mod.handleRookWebhook(new Request("http://localhost/x", { method: "POST", body: "{nope" }), "data");
    expect(bad.status).toBe(400);
    const big = await mod.handleRookWebhook(new Request("http://localhost/x", { method: "POST", headers: { "content-length": String(17 * 1024 * 1024) }, body: "{}" }), "data");
    expect(big.status).toBe(413);
  });

  it("notificación user_permission_failed → conexión en error e incidencia (sin duplicar)", async () => {
    const n = mock.mockNotification({ userId: rookUserId, clientUuid, action: "user_permission_failed", dataSource: "Oura", level: "warn" });
    expect((await post("notification", n)).status).toBe(200);
    await flush();
    const conn = await db.connection.findUniqueOrThrow({ where: { profileId_dataSource: { profileId: user.id, dataSource: "Oura" } } });
    expect(conn.status).toBe("PERMISSION_FAILED");
    await post("notification", { ...n, action_datetime: mock.rookDatetime(new Date()) });
    await flush();
    const incidents = await db.incident.findMany({ where: { profileId: user.id, action: "user_permission_failed" } });
    expect(incidents).toHaveLength(1);
    expect(incidents[0].severity).toBe("WARN");
    expect(await db.auditLog.count({ where: { target: user.id, action: "rook.user_permission_failed" } })).toBe(2);

    // Reconectar resuelve la incidencia
    await post("notification", mock.mockNotification({ userId: rookUserId, clientUuid, action: "user_connected", dataSource: "Oura", at: new Date(Date.now() + 1000) }));
    await flush();
    expect((await db.connection.findUniqueOrThrow({ where: { id: conn.id } })).status).toBe("CONNECTED");
    expect((await db.incident.findUniqueOrThrow({ where: { id: incidents[0].id } })).resolvedAt).not.toBeNull();
  });

  it("sin clave de firma: sandbox acepta con warning; producción rechaza", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    delete process.env.ROOK_WEBHOOK_SIGNING_KEY;
    try {
      const n = mock.mockNotification({ userId: rookUserId, clientUuid, action: "app_opened" });
      expect((await post("notification", n, { hash: null })).status).toBe(200);
      expect(warn.mock.calls.some((c) => String(c[0]).includes("solo sandbox"))).toBe(true);
      process.env.ROOK_ENV = "production";
      expect((await post("notification", n, { hash: null })).status).toBe(401);
      await flush();
    } finally {
      process.env.ROOK_WEBHOOK_SIGNING_KEY = KEY;
      process.env.ROOK_ENV = "sandbox";
      warn.mockRestore();
    }
  });
});
