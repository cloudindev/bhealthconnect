import { describe, expect, it } from "vitest";
import { parseRange } from "@/lib/analytics/range";

describe("parseRange", () => {
  it("defaults to 30 days ending today", () => {
    expect(parseRange({}, "2026-12-04")).toMatchObject({ key: "30", from: "2026-11-05", to: "2026-12-04", days: 30 });
    expect(parseRange({ range: "7" }, "2026-12-04")).toMatchObject({ from: "2026-11-28", days: 7 });
    expect(parseRange({ range: "bogus" }, "2026-12-04").days).toBe(30);
  });
  it("custom ranges are ordered, clamped to today and to 2 years", () => {
    expect(parseRange({ range: "custom", from: "2026-11-10", to: "2026-11-01" }, "2026-12-04")).toMatchObject({ from: "2026-11-01", to: "2026-11-10", days: 10 });
    expect(parseRange({ range: "custom", from: "2026-11-30", to: "2027-01-01" }, "2026-12-04")).toMatchObject({ to: "2026-12-04", days: 5 });
    expect(parseRange({ range: "custom", from: "2020-01-01" }, "2026-12-04").days).toBe(731);
    expect(parseRange({ range: "custom" }, "2026-12-04").key).toBe("30");
  });
});
