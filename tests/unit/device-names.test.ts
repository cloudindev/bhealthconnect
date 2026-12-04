import { describe, expect, it } from "vitest";
import { deviceNamesOf } from "@/lib/rook/normalize";

describe("deviceNamesOf", () => {
  it("lee los nombres de los aparatos de Apple Health, sin ids ni duplicados", () => {
    const doc = {
      data_structure: "physical_summary",
      physical_health: {
        summary: {
          physical_summary: {
            non_structured_data_array: [
              {
                sources: [{ name: "iPhone de Ana", bundleId: "com.apple.health.X" }, { name: "Apple Watch de Ana" }],
                countBySource: [{ sourceName: "iPhone de Ana", count: 10 }],
                granularSamples: [{ source: "com.apple.health.605420A1-76B4-4D86-AA37-07DD9D73A7A4" }],
              },
            ],
          },
        },
      },
    };
    expect(deviceNamesOf(doc)).toEqual(["iPhone de Ana", "Apple Watch de Ana"]);
  });

  it("devuelve [] si no hay nombres", () => {
    expect(deviceNamesOf({ data_structure: "sleep_summary" })).toEqual([]);
  });
});
