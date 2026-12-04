import { afterEach, describe, expect, it } from "vitest";
import { normalizeSerial, serialRegex, validateProof, validateSerial } from "@/lib/biow/serial";

afterEach(() => {
  delete process.env.BIOW_SERIAL_REGEX;
});

describe("biow serial", () => {
  it("normalizes case, spaces and dashes", () => {
    expect(normalizeSerial(" bw-12 34_ab.c ")).toBe("BW1234ABC");
  });
  it("validates alphanumeric 6–20 by default", () => {
    expect(validateSerial("ab12cd")).toEqual({ ok: true, serial: "AB12CD" });
    expect(validateSerial("abc").ok).toBe(false);
    expect(validateSerial("A".repeat(21)).ok).toBe(false);
    expect(validateSerial("ÁB12CD").ok).toBe(false);
    expect(validateSerial("").ok).toBe(false);
  });
  it("uses BIOW_SERIAL_REGEX when configured and falls back on invalid regex", () => {
    process.env.BIOW_SERIAL_REGEX = "^BW[0-9]{8}$";
    expect(validateSerial("bw-1234-5678").ok).toBe(true);
    expect(validateSerial("XX12345678").ok).toBe(false);
    process.env.BIOW_SERIAL_REGEX = "([";
    expect(serialRegex().source).toBe("^[A-Z0-9]{6,20}$");
  });
  it("validates proof files", () => {
    expect(validateProof({ type: "image/jpeg", size: 1000 })).toBeNull();
    expect(validateProof({ type: "application/zip", size: 1000 })).toMatch(/foto/);
    expect(validateProof({ type: "image/png", size: 11 * 1024 * 1024 })).toMatch(/10 MB/);
    expect(validateProof({ type: "", size: 0 })).toBeNull();
  });
});
