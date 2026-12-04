import { describe, expect, it } from "vitest";
import { groupList, missingGroups, sampleRows, SAMPLE_SOURCE } from "@/lib/analytics/sample";

const apple = [{ date: "2026-12-01", source: "Apple Health", pillar: "PHYSICAL", metrics: { steps: 4000, kcalActive: 80 } }];

describe("datos de ejemplo", () => {
  it("detecta los apartados sin ningún dato para la fuente", () => {
    expect(missingGroups(apple, "Apple Health")).toEqual(["Sueño", "Corazón", "Cuerpo"]);
    expect(missingGroups(apple, "Oura")).toEqual(["Sueño", "Corazón", "Actividad", "Cuerpo"]);
    expect(missingGroups(apple)).toEqual(["Sueño", "Corazón", "Cuerpo"]);
  });

  it("genera solo las métricas de los apartados que faltan, de forma determinista", () => {
    const a = sampleRows({ seed: "u1", endDate: "2026-12-03", days: 30, groups: ["Sueño"], source: "Apple Health" });
    const b = sampleRows({ seed: "u1", endDate: "2026-12-03", days: 30, groups: ["Sueño"], source: "Apple Health" });
    expect(a).toEqual(b);
    expect(a.length).toBeGreaterThan(20);
    expect(a.every((r) => r.source === "Apple Health")).toBe(true);
    const keys = new Set(a.flatMap((r) => Object.keys(r.metrics)));
    expect(keys.has("sleepTotalMin")).toBe(true);
    expect(keys.has("steps")).toBe(false);
    expect(keys.has("restingHr")).toBe(false);
    expect(sampleRows({ seed: "u1", endDate: "2026-12-03", days: 30, groups: [], source: SAMPLE_SOURCE })).toEqual([]);
  });

  it("redacta la lista de apartados", () => {
    expect(groupList(["Sueño", "Corazón"])).toBe("sueño y corazón");
    expect(groupList(["Cuerpo"])).toBe("cuerpo");
  });
});
