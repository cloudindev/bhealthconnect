import { describe, expect, it } from "vitest";
import { fmt, fmtDelta } from "@/lib/charts/format";

describe("format", () => {
  it("formats values by kind", () => {
    expect(fmt("cm", 172.4)).toBe("172 cm");
    expect(fmt("hm", 439)).toBe("7 h 19");
    expect(fmt("clock", 23.5)).toBe("23:30");
    expect(fmt("clock", 24.25)).toBe("00:15");
    expect(fmt("km", 7400)).toBe("7,4 km");
    expect(fmt("bpm", null)).toBe("—");
  });
  it("formats signed deltas, durations in minutes and ± for zero", () => {
    expect(fmtDelta("hm", -4)).toBe("−4 min");
    expect(fmtDelta("bpm", 3)).toBe("+3 lpm");
    expect(fmtDelta("pct", -0.2)).toBe("±0 %");
    expect(fmtDelta("clock", 0.5)).toBe("+30 min");
    expect(fmtDelta("int", null)).toBe("");
  });
});
