import { randomBytes } from "node:crypto";
import { beforeAll, describe, expect, it } from "vitest";
import { decryptField, encryptField, hashToken, newToken, signValue, verifySignedValue } from "@/lib/crypto";

beforeAll(() => {
  process.env.APP_ENCRYPTION_KEY = randomBytes(32).toString("base64");
});

describe("crypto", () => {
  it("AES-256-GCM round-trips and uses a fresh IV", () => {
    const a = encryptField("SN-123456");
    const b = encryptField("SN-123456");
    expect(a).not.toBe(b);
    expect(decryptField(a)).toBe("SN-123456");
  });

  it("detects tampering", () => {
    const parts = encryptField("secret").split(".");
    parts[3] = Buffer.from("other").toString("base64url");
    expect(() => decryptField(parts.join("."))).toThrow();
  });

  it("signed values verify, expire and reject forgery", () => {
    const s = signValue("/app/dispositivos", 60, 1_000);
    expect(verifySignedValue(s, 2_000)).toBe("/app/dispositivos");
    expect(verifySignedValue(s, 1_000 + 61_000)).toBeNull();
    expect(verifySignedValue(s.replace(/.$/, (c) => (c === "A" ? "B" : "A")), 2_000)).toBeNull();
    expect(verifySignedValue("garbage", 2_000)).toBeNull();
  });

  it("invite tokens are 32 random bytes and only the sha256 is stored", () => {
    const { token, hash } = newToken();
    expect(Buffer.from(token, "base64url")).toHaveLength(32);
    expect(hash).toBe(hashToken(token));
    expect(hash).toMatch(/^[a-f0-9]{64}$/);
  });
});
