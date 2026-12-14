import { describe, expect, it } from "vitest";
import { combinedSeries, sourceOrder } from "@/lib/analytics/combine";
import { weeklyKpis } from "@/lib/analytics/weekly";

const rows = [
  { date: "2026-11-01", source: "Garmin", metrics: { steps: 9000, hrvRmssd: 40 } },
  { date: "2026-11-01", source: "Oura", metrics: { steps: 7000, hrvRmssd: 50 } },
  { date: "2026-11-02", source: "Garmin", metrics: { steps: 10000 } },
];

describe("combine", () => {
  it("orders by per-metric preference, then primary, then SOURCE_PRIORITY", () => {
    expect(sourceOrder("steps", ["Garmin", "Oura", "Zeta"])).toEqual(["Oura", "Garmin", "Zeta"]);
    expect(sourceOrder("steps", ["Garmin", "Oura"], { primary: "Garmin" })).toEqual(["Garmin", "Oura"]);
    expect(sourceOrder("steps", ["Garmin", "Oura"], { primary: "Oura", perMetric: { steps: "Garmin" } })).toEqual(["Garmin", "Oura"]);
  });
  it("picks one source per day and falls back when missing", () => {
    expect(combinedSeries(rows, "steps")).toEqual([
      { date: "2026-11-01", value: 7000, source: "Oura" },
      { date: "2026-11-02", value: 10000, source: "Garmin" },
    ]);
    expect(combinedSeries(rows, "steps", { perMetric: { steps: "Garmin" } })[0].value).toBe(9000);
    expect(combinedSeries(rows, "hrvRmssd", {}, "Garmin")).toEqual([{ date: "2026-11-01", value: 40, source: "Garmin" }]);
  });
  it("builds weekly KPIs with deltas", () => {
    const r = [
      { date: "2026-11-24", source: "Oura", metrics: { restingHr: 58, steps: 8000 } },
      { date: "2026-12-01", source: "Oura", metrics: { restingHr: 55, steps: 9000 } },
    ];
    const k = weeklyKpis(r, "2026-12-01", "2026-12-07", "2026-11-24");
    expect(k.find((x) => x.label === "FC en reposo")).toEqual({ label: "FC en reposo", value: "55 lpm", delta: "−3 lpm", good: true });
    expect(k.find((x) => x.label === "Pasos al día")?.good).toBe(true);
    expect(k.find((x) => x.label === "HRV")).toBeUndefined();
  });
});

describe("combine: pillar preference", () => {
  it("takes nightly resting HR from the sleep summary over the daily one", () => {
    const r = [
      { date: "2026-11-01", source: "Garmin", pillar: "SLEEP", metrics: { restingHr: 52 } },
      { date: "2026-11-01", source: "Garmin", pillar: "PHYSICAL", metrics: { restingHr: 60, steps: 5 } },
      { date: "2026-11-02", source: "Garmin", pillar: "PHYSICAL", metrics: { restingHr: 61 } },
    ];
    expect(combinedSeries(r, "restingHr").map((p) => p.value)).toEqual([52, 61]);
    expect(combinedSeries([...r].reverse(), "restingHr").map((p) => p.value)).toEqual([52, 61]);
  });
});

describe("dispositivo seleccionado (sin vista combinada)", () => {
  it("el pedido, si no el principal, si no el primero", async () => {
    const { pickSource } = await import("@/lib/analytics/combine");
    const sources = ["Fitbit", "Apple Health"];
    expect(pickSource(sources, "Apple Health", "Fitbit")).toBe("Apple Health");
    expect(pickSource(sources, "Garmin", "Fitbit")).toBe("Fitbit");
    expect(pickSource(sources, null, null)).toBe("Fitbit");
    expect(pickSource(sources, undefined, "Oura")).toBe("Fitbit");
    expect(pickSource([], "Fitbit", "Fitbit")).toBeNull();
  });
});
