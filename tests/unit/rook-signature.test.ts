import { describe, expect, it } from "vitest";
import sleep from "@/fixtures/rook/sleep_summary.json";
import activity from "@/fixtures/rook/physical.activity_event.json";
import { computeRookHash, dataParts, documentDatetime, notificationParts, verifyRookHash } from "@/lib/rook/signature";

const KEY = "test-secret-not-real";
const VECTOR = "fbd3610e9e8249696581ca0d500cde366586fbb3013a297598745f0720d6c577";
const notification = {
  client_uuid: "11111111-2222-4333-8444-555555555555",
  user_id: "user-001",
  action_datetime: "2026-10-19T10:00:00.000000Z",
  action: "user_connected",
};

describe("X-ROOK-HASH", () => {
  it("matches the official test vector", () => {
    expect(computeRookHash(KEY, notificationParts(notification))).toBe(VECTOR);
  });

  it("verifies with timing-safe comparison (and is case-insensitive on the header)", () => {
    expect(verifyRookHash(KEY, notificationParts(notification), VECTOR)).toBe(true);
    expect(verifyRookHash(KEY, notificationParts(notification), VECTOR.toUpperCase())).toBe(true);
  });

  it("rejects missing, malformed or tampered signatures", () => {
    expect(verifyRookHash(KEY, notificationParts(notification), null)).toBe(false);
    expect(verifyRookHash(KEY, notificationParts(notification), "abc")).toBe(false);
    expect(verifyRookHash(KEY, notificationParts({ ...notification, user_id: "user-002" }), VECTOR)).toBe(false);
    expect(verifyRookHash("other-key", notificationParts(notification), VECTOR)).toBe(false);
  });

  it("treats missing parts as empty strings", () => {
    const { action_datetime: _omit, ...noDate } = notification;
    expect(computeRookHash(KEY, notificationParts(noDate))).toBe(computeRookHash(KEY, [notification.client_uuid, notification.user_id, ""]));
  });

  it("uses metadata.datetime_string for data documents (summaries and events)", () => {
    expect(documentDatetime(sleep)).toBe("2026-05-07T06:17:11.000000+10:00");
    expect(dataParts(sleep as Record<string, unknown>)).toEqual(["{{client_uuid}}", "{{user_id}}", "2026-05-07T06:17:11.000000+10:00"]);
    expect(documentDatetime(activity)).toBe("2026-04-13T06:10:53.000000+12:00");
  });
});
