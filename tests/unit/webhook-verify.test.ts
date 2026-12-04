import { describe, expect, it } from "vitest";
import { computeRookHash } from "@/lib/rook/signature";
import { verifyWebhook } from "@/lib/webhooks/verify";

const cfg = { env: "sandbox" as const, clientUuid: "11111111-2222-4333-8444-555555555555", signingKey: "test-secret-not-real" };
const n = { client_uuid: cfg.clientUuid, user_id: "user-001", action: "user_connected", action_datetime: "2026-10-19T10:00:00.000000Z" };
const good = "fbd3610e9e8249696581ca0d500cde366586fbb3013a297598745f0720d6c577";
const doc = {
  client_uuid: cfg.clientUuid,
  user_id: "u1",
  data_structure: "sleep_summary",
  sleep_health: { summary: { sleep_summary: { metadata: { datetime_string: "2026-11-01T07:00:00.000000+01:00" } } } },
};

describe("verifyWebhook", () => {
  it("accepts the official vector", () => {
    expect(verifyWebhook("notification", n, good, cfg)).toEqual({ accept: true, signatureValid: true, warning: undefined });
    expect(verifyWebhook("notification", n, good.toUpperCase(), cfg).accept).toBe(true);
  });
  it("rejects missing or wrong signatures with 401", () => {
    expect(verifyWebhook("notification", n, null, cfg)).toMatchObject({ accept: false, status: 401, reason: "missing_signature" });
    expect(verifyWebhook("notification", n, good.replace(/.$/, "0"), cfg)).toMatchObject({ accept: false, status: 401, reason: "invalid_signature" });
    expect(verifyWebhook("notification", { ...n, user_id: "user-002" }, good, cfg)).toMatchObject({ reason: "invalid_signature" });
  });
  it("signs data documents with metadata.datetime_string", () => {
    const h = computeRookHash(cfg.signingKey, [cfg.clientUuid, "u1", "2026-11-01T07:00:00.000000+01:00"]);
    expect(verifyWebhook("data", doc, h, cfg).accept).toBe(true);
  });
  it("checks client_uuid after the signature", () => {
    const other = { ...n, client_uuid: "x" };
    const h = computeRookHash(cfg.signingKey, ["x", "user-001", n.action_datetime]);
    expect(verifyWebhook("notification", other, h, cfg)).toMatchObject({ accept: false, reason: "client_uuid_mismatch" });
  });
  it("without signing key: sandbox accepts with warning, production rejects", () => {
    const noKey = { ...cfg, signingKey: undefined };
    const r = verifyWebhook("notification", n, null, noKey);
    expect(r).toMatchObject({ accept: true, signatureValid: false });
    expect(r.accept && r.warning).toMatch(/sandbox/);
    expect(verifyWebhook("notification", n, good, { ...noKey, env: "production" })).toMatchObject({ accept: false, status: 401, reason: "signing_key_missing" });
  });
});
