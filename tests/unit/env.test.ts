import { describe, expect, it } from "vitest";
import { isLocale } from "@/i18n/config";

describe("i18n config", () => {
  it("accepts supported locales only", () => {
    expect(isLocale("es")).toBe(true);
    expect(isLocale("en")).toBe(true);
    expect(isLocale("fr")).toBe(false);
  });
});
