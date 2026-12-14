import { describe, expect, it } from "vitest";
import sleep from "@/fixtures/rook/sleep_summary.json";
import physical from "@/fixtures/rook/physical_summary.json";
import body from "@/fixtures/rook/body_summary.json";
import activity from "@/fixtures/rook/physical.activity_event.json";
import bp from "@/fixtures/rook/body.blood_pressure_event.json";
import { canonicalSource, normalizeDocument, parseRookDatetime, shouldOverwrite, temperatureC } from "@/lib/rook/normalize";
import { generateMockHistory, mockSleepSummary } from "@/lib/rook/mock-data";

/**
 * Los ejemplos de ROOK son resúmenes combinados (varias fuentes). Para probar la extracción
 * de campos se dejan con su primera fuente; la regla de combinados tiene sus propios tests.
 */
function singleSource<T>(doc: T): T {
  const copy = JSON.parse(JSON.stringify(doc));
  const walk = (o: unknown): void => {
    if (!o || typeof o !== "object") return;
    for (const [k, v] of Object.entries(o as Record<string, unknown>)) {
      if (k === "sources_of_data_array" && Array.isArray(v)) (o as Record<string, unknown>)[k] = v.slice(0, 1);
      else walk(v);
    }
  };
  walk(copy);
  return copy;
}

describe("normalizeDocument — real ROOK fixtures", () => {
  it("sleep summary", () => {
    const r = normalizeDocument(singleSource(sleep));
    expect(r.ok).toBe(true);
    if (!r.ok || !r.summary) throw new Error("expected summary");
    expect(r.summary).toMatchObject({ pillar: "SLEEP", date: "2026-05-07", source: "Oura", documentVersion: 1 });
    expect(r.summary.metrics).toMatchObject({
      sleepTotalMin: 465.5,
      sleepDeepMin: 49.5,
      sleepRemMin: 120.5,
      sleepLightMin: 295.5,
      sleepLatencyMin: 19,
      sleepAwakeMin: 59.2,
      sleepEfficiency: 89,
      restingHr: 60,
      avgHr: 60,
      hrvRmssd: 66,
      hrvSdnn: 60,
      spo2Avg: 96,
      respRate: 17,
      sleepStart: "2026-05-06T21:32:29.000000+10:00",
    });
    expect(r.summary.metrics.skinTempC).toBeUndefined(); // objeto vacío en la fuente → sin valor
  });

  it("physical summary", () => {
    const r = normalizeDocument(singleSource(physical));
    if (!r.ok || !r.summary) throw new Error("expected summary");
    expect(r.summary.pillar).toBe("PHYSICAL");
    expect(r.summary.date).toBe("2026-04-22");
    expect(typeof r.summary.metrics.steps).toBe("number");
    expect(typeof r.summary.metrics.stressAvg).toBe("number");
    expect(r.summary.metrics.hrvRmssd).toBeUndefined(); // null en la fuente
  });

  it("body summary", () => {
    const r = normalizeDocument(singleSource(body));
    if (!r.ok || !r.summary) throw new Error("expected summary");
    expect(r.summary.metrics).toMatchObject({ weightKg: 84.82, bmi: 28.43, heightCm: 172, restingHr: 58 });
  });

  it("clinical_ready (exportación FHIR) se acepta sin métricas", () => {
    const r = normalizeDocument({ data_structure: "clinical_ready", user_id: "u", clinical_ready: { metadata: {} } });
    expect(r).toEqual({ ok: true, summary: null, events: [] });
  });

  it("events keep type, datetime and source", () => {
    const r = normalizeDocument(activity);
    if (!r.ok) throw new Error(r.error);
    expect(r.events.length).toBeGreaterThan(0);
    expect(r.events[0]).toMatchObject({ type: "activity", pillar: "PHYSICAL", datetime: "2026-04-13T06:10:53.000000+12:00", source: "Garmin" });
    const b = normalizeDocument(bp);
    if (!b.ok) throw new Error(b.error);
    expect(b.events[0].pillar).toBe("BODY");
  });

  it("returns errors instead of throwing on broken input", () => {
    expect(normalizeDocument(null).ok).toBe(false);
    expect(normalizeDocument({ data_structure: "sleep_summary" }).ok).toBe(false);
    expect(normalizeDocument({ data_structure: "weird_thing" }).ok).toBe(false);
  });

  it("tolerates nulls, strings and source variations", () => {
    const doc = mockSleepSummary({ userId: "u", clientUuid: "c", source: "Apple Health - Third Party", date: "2026-11-30" });
    const s = (doc.sleep_health as { summary: { sleep_summary: { duration: Record<string, unknown> } } }).summary.sleep_summary.duration;
    s.deep_sleep_duration_seconds_int = null;
    s.rem_sleep_duration_seconds_int = "3600";
    const r = normalizeDocument(doc);
    if (!r.ok || !r.summary) throw new Error("expected summary");
    expect(r.summary.source).toBe("Apple Health");
    expect(r.summary.metrics.sleepDeepMin).toBeUndefined();
    expect(r.summary.metrics.sleepRemMin).toBe(60);
    expect(r.summary.date).toBe("2026-11-30");
  });
});

describe("helpers", () => {
  it("canonicalSource", () => {
    expect(canonicalSource("garmin")).toBe("Garmin");
    expect(canonicalSource("Health Connect - Third Party")).toBe("Health Connect");
    expect(canonicalSource(undefined)).toBe("unknown");
  });
  it("temperatureC handles variants", () => {
    expect(temperatureC({ temperature_celsius_float: 36.512 })).toBe(36.51);
    expect(temperatureC({ value: 98.6, unit: "F" })).toBe(37);
    expect(temperatureC({})).toBeUndefined();
  });
  it("parses ROOK datetimes with microseconds and spaces", () => {
    expect(parseRookDatetime("2026-05-06T21:32:29.123456+10:00")?.toISOString()).toBe("2026-05-06T11:32:29.123Z");
    expect(parseRookDatetime("2026-05-06 21:36:24.818000+10:00")?.toISOString()).toBe("2026-05-06T11:36:24.818Z");
    expect(parseRookDatetime("nope")).toBeNull();
  });
  it("idempotency: overwrite only with >= document_version", () => {
    expect(shouldOverwrite(1, null)).toBe(true);
    expect(shouldOverwrite(2, 1)).toBe(true);
    expect(shouldOverwrite(1, 1)).toBe(true);
    expect(shouldOverwrite(1, 2)).toBe(false);
  });
});

describe("mock generator", () => {
  it("is deterministic and produces 90 days per pillar", () => {
    const a = generateMockHistory({ userId: "u1", clientUuid: "c", source: "Garmin", endDate: "2026-12-01", days: 90 });
    const b = generateMockHistory({ userId: "u1", clientUuid: "c", source: "Garmin", endDate: "2026-12-01", days: 90 });
    expect(a).toEqual(b);
    expect(a.filter((d) => d.data_structure === "sleep_summary")).toHaveLength(90);
    expect(a.filter((d) => d.data_structure === "physical_summary")).toHaveLength(90);
    const all = a.map(normalizeDocument);
    expect(all.every((r) => r.ok)).toBe(true);
    const dates = all.flatMap((r) => (r.ok && r.summary?.pillar === "SLEEP" ? [r.summary.date] : []));
    expect(new Set(dates).size).toBe(90);
    expect(dates.at(-1)).toBe("2026-12-01");
  });
});

describe("resúmenes combinados de varias fuentes", () => {
  const combined = (sources: string[]) => ({
    data_structure: "physical_summary",
    document_version: 3,
    physical_health: {
      summary: {
        physical_summary: {
          metadata: { datetime_string: "2026-12-08T00:00:00Z", sources_of_data_array: sources },
          distance: { steps_int: 23825 },
          heart_rate: { hrv_avg_rmssd_float: 14.5 },
          non_structured_data: [
            { source_of_data_string: "Apple Health", sources: [{ name: "iPhone de Ana" }] },
            { source_of_data_string: "Google Health", hrv: { dataPoints: [{ dailyHeartRateVariability: { averageHeartRateVariabilityMilliseconds: 14.5 } }] } },
            { source_of_data_string: "Google Health", height: { dataPoints: [{ height: { heightMillimeters: "1740" } }] } },
          ],
        },
      },
    },
  });

  it("no se atribuye a ningún dispositivo: solo rescata lo identificado por fuente", () => {
    const r = normalizeDocument(combined(["Apple Health", "Google Health"]));
    expect(r.ok && r.summary).toBe(null);
    expect(r.ok && r.combined).toBe(true);
    expect(r.ok && r.partials).toEqual([
      { kind: "summary", pillar: "PHYSICAL", date: "2026-12-08", datetime: "2026-12-08T00:00:00Z", source: "Google Health", documentVersion: 0, metrics: { hrvRmssd: 14.5, heightCm: 174 }, partial: true },
    ]);
  });

  it("un resumen de una sola fuente se procesa como siempre", () => {
    const r = normalizeDocument(combined(["Google Health"]));
    expect(r.ok && r.summary?.source).toBe("Google Health");
    expect(r.ok && r.summary?.metrics.steps).toBe(23825);
    expect(r.ok && r.partials).toBeUndefined();
  });
});

describe("productos de ROOK que no usamos", () => {
  it("Scores y Signals no generan métricas ni errores", () => {
    for (const ds of ["health_score", "alert_summary", "alert_event"]) {
      expect(normalizeDocument({ data_structure: ds, user_id: "u" })).toEqual({ ok: true, summary: null, events: [] });
    }
  });
});
