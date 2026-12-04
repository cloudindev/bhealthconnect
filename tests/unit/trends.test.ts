import { describe, expect, it } from "vitest";
import { addDays, baseline, comparePeriods, describeTrend, linearSlope, movingAverage, recoveryIndex, recoveryLabel } from "@/lib/analytics/trends";

const series = (start: string, values: Array<number | null>) =>
  values.flatMap((v, i) => (v === null ? [] : [{ date: addDays(start, i), value: v }]));

describe("baseline", () => {
  it("uses the first 14 calendar days with data and needs at least 7", () => {
    const s = series("2026-10-01", [50, 52, 48, 50, 54, 46, 50, 999]); // día 8 dentro de la ventana
    const b = baseline(s);
    expect(b.ready).toBe(true);
    expect(b.n).toBe(8);
    expect(b.from).toBe("2026-10-01");
    expect(b.to).toBe("2026-10-14");
    const late = baseline([...series("2026-10-01", [50, 52, 48, 50, 54, 46, 50]), { date: "2026-10-20", value: 999 }]);
    expect(late.mean).toBeCloseTo(50, 5);
    expect(late.sd).toBeCloseTo(2.58, 2);
  });
  it("reports 'collecting' with fewer than 7 days", () => {
    expect(baseline(series("2026-10-01", [1, 2, 3, null, null, null, null, null, null, null, null, null, null, null, 9, 9, 9, 9]))).toMatchObject({ ready: false, mean: null, n: 3 });
    expect(baseline([])).toMatchObject({ ready: false, n: 0 });
  });
});

describe("comparePeriods", () => {
  it("compares with the previous period of equal length and counts days", () => {
    const s = series("2026-11-01", [10, 10, 10, 10, 10, 10, 10, 20, 20, null, 20, 20, 20, 20]);
    const c = comparePeriods(s, "2026-11-08", "2026-11-14");
    expect(c).toMatchObject({ current: 20, previous: 10, delta: 10, deltaPct: 100, daysCurrent: 6, daysPrevious: 7 });
    expect(comparePeriods(s, "2026-12-01", "2026-12-07")).toMatchObject({ current: null, delta: null, daysCurrent: 0 });
  });
});

describe("trend", () => {
  it("7-day moving average over calendar days", () => {
    const m = movingAverage(series("2026-11-01", [1, 2, 3, 4, 5, 6, 7, 8]));
    expect(m[0].avg).toBe(1);
    expect(m[6].avg).toBe(4);
    expect(m[7].avg).toBe(5);
  });
  it("linear regression slope per day (with gaps)", () => {
    expect(linearSlope(series("2026-11-01", [0, 2, null, 6, 8]))).toBeCloseTo(2, 6);
    expect(linearSlope(series("2026-11-01", [5, 5]))).toBeNull();
    expect(describeTrend(2, 30, 5)).toBe("sube");
    expect(describeTrend(-0.01, 30, 5)).toBe("estable");
    expect(describeTrend(-1, 30, 5)).toBe("baja");
  });
});

describe("recoveryIndex", () => {
  const b = (m: number, s: number) => ({ ready: true, mean: m, sd: s, n: 14, from: "x", to: "y" });
  const baselines = { hrv: b(50, 5), restingHr: b(55, 2), sleepEfficiency: b(85, 5), stress: b(30, 10) };
  it("is 50 at baseline and moves with the signed z-scores (35/25/25/15)", () => {
    expect(recoveryIndex({ hrv: 50, restingHr: 55, sleepEfficiency: 85, stress: 30 }, baselines)?.score).toBe(50);
    // HRV +1 sd (bueno) y FC +1 sd (malo): 0.35 − 0.25 = 0.10 → 51.5 → 52
    expect(recoveryIndex({ hrv: 55, restingHr: 57, sleepEfficiency: 85, stress: 30 }, baselines)?.score).toBe(52);
    const good = recoveryIndex({ hrv: 60, restingHr: 51, sleepEfficiency: 95, stress: 10 }, baselines)!;
    expect(good.score).toBe(80);
    expect(good.components).toEqual({ hrv: 2, restingHr: 2, sleepEfficiency: 2, stress: 2 });
  });
  it("clips to 0–100, renormalizes missing components and needs HRV or RHR", () => {
    expect(recoveryIndex({ hrv: 0, restingHr: 99, sleepEfficiency: 0, stress: 100 }, baselines)?.score).toBe(5);
    const partial = recoveryIndex({ hrv: 55 }, baselines)!;
    expect(partial.score).toBe(65);
    expect(partial.coverage).toBe(0.35);
    expect(recoveryIndex({ sleepEfficiency: 90 }, baselines)).toBeNull();
    expect(recoveryIndex({ hrv: 55 }, { hrv: { ...b(50, 5), ready: false } })).toBeNull();
    expect(recoveryLabel(75)).toMatch(/encima/);
  });
});
