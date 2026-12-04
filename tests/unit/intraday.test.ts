import { describe, expect, it } from "vitest";
import { clockHours, extractHrGranular } from "@/lib/analytics/intraday";

describe("intraday", () => {
  it("extracts and sorts HR granular points at any depth", () => {
    const doc = {
      physical_health: {
        summary: {
          physical_summary: {
            heart_rate: {
              hr_granular_data_array: [
                { datetime_string: "2026-11-20T10:15:00.000000+01:00", hr_bpm_int: 70 },
                { datetime_string: "2026-11-20T00:00:00.000000+01:00", hr_bpm_int: 55 },
                { datetime_string: "bad", hr_bpm_int: 60 },
                { datetime_string: "2026-11-20T11:00:00+01:00", hr_bpm_int: 400 },
              ],
            },
          },
        },
      },
    };
    expect(extractHrGranular(doc)).toEqual([
      { t: "00:00", bpm: 55 },
      { t: "10:15", bpm: 70 },
    ]);
    expect(extractHrGranular({})).toEqual([]);
  });
  it("reads the recorded local clock time", () => {
    expect(clockHours("2026-11-20T23:30:00.000000+01:00")).toBe(23.5);
    expect(clockHours(null)).toBeNull();
  });
});
