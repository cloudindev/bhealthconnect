import { describe, expect, it } from "vitest";
import { currentConsent, hasScope, isScope } from "@/lib/consent/scopes";

const d = (s: string) => new Date(s);

describe("consent scopes", () => {
  const consents = [
    { scopes: ["wearable_data", "marketing"], acceptedAt: d("2026-01-01"), withdrawnAt: d("2026-02-01") },
    { scopes: ["wearable_data"], acceptedAt: d("2026-02-01"), withdrawnAt: null },
  ];

  it("uses the latest non-withdrawn consent", () => {
    expect(currentConsent(consents)?.scopes).toEqual(["wearable_data"]);
    expect(hasScope(consents, "wearable_data")).toBe(true);
    expect(hasScope(consents, "marketing")).toBe(false);
  });

  it("returns no consent when all are withdrawn", () => {
    expect(hasScope([{ ...consents[0] }], "wearable_data")).toBe(false);
  });

  it("validates scope names", () => {
    expect(isScope("research_anonymized")).toBe(true);
    expect(isScope("sell_my_data")).toBe(false);
  });
});
