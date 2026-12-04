import { describe, expect, it } from "vitest";
import { csvCell, toCsv } from "@/lib/export/csv";

describe("csv", () => {
  it("escapes quotes, commas and newlines", () => {
    expect(csvCell('a "b", c')).toBe('"a ""b"", c"');
    expect(csvCell("x\ny")).toBe('"x\ny"');
    expect(csvCell(null)).toBe("");
  });
  it("neutralizes formula injection", () => {
    expect(csvCell("=HYPERLINK(1)")).toBe("'=HYPERLINK(1)");
    expect(csvCell("@cmd")).toBe("'@cmd");
  });
  it("builds rows with CRLF", () => {
    expect(toCsv(["a", "b"], [[1, new Date("2026-01-01T00:00:00Z")]])).toBe("a,b\r\n1,2026-01-01T00:00:00.000Z\r\n");
  });
});
