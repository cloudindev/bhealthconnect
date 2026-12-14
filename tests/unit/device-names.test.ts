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

describe("hardwareOf", () => {
  it("deduce el tipo de aparato del nombre o de la fuente", async () => {
    const { hardwareOf } = await import("@/lib/devices");
    expect(hardwareOf("Apple Health", ["iPhone de Ana"])).toBe("iPhone");
    expect(hardwareOf("Apple Health", ["iPhone de Ana", "Apple Watch de Ana"])).toBe("iPhone y Apple Watch");
    expect(hardwareOf("Apple Health", [])).toBe("iPhone");
    expect(hardwareOf("Health Connect")).toBe("Móvil Android");
    expect(hardwareOf("Oura")).toBe("Anillo");
    expect(hardwareOf("Garmin")).toBe("Reloj");
    expect(hardwareOf("Google Health")).toBe("Pixel Watch o Fitbit");
    expect(hardwareOf("Google Health", ["Pixel Watch 3"])).toBe("Pixel Watch");
  });
});

describe("Fitbit ↔ Google Health", () => {
  it("los datos van a la conexión que eligió el usuario", async () => {
    const { ownerSource, twinOf } = await import("@/lib/devices");
    expect(twinOf("Fitbit")).toBe("Google Health");
    expect(twinOf("google_health")).toBe("Fitbit");
    expect(twinOf("Garmin")).toBeNull();
    expect(ownerSource("Google Health", ["Fitbit", "Apple Health"])).toBe("Fitbit");
    expect(ownerSource("Google Health", ["Google Health"])).toBe("Google Health");
    expect(ownerSource("Google Health", ["Fitbit", "Google Health"])).toBe("Google Health");
    expect(ownerSource("Google Health", [])).toBe("Google Health");
    expect(ownerSource("Fitbit", ["Google Health"])).toBe("Google Health");
    expect(ownerSource("Garmin", ["Fitbit"])).toBe("Garmin");
  });

  it("en una fuente por API el nombre del iPhone no define el aparato", async () => {
    const { hardwareOf } = await import("@/lib/devices");
    expect(hardwareOf("Fitbit", ["iPhone de Luis"])).toBe("Pulsera");
    expect(hardwareOf("Apple Health", ["iPhone de Luis"])).toBe("iPhone");
  });
});
