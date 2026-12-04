import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/db", () => ({ db: {} }));
vi.mock("@/lib/supabase/server", () => ({ createAdminClient: () => ({}) }));
vi.mock("@/lib/email/send", () => ({ sendEmail: async () => ({ ok: true }) }));

const { effectiveStatus, parseInviteCsv } = await import("@/lib/invites");

describe("parseInviteCsv", () => {
  it("parses rows with optional header, names with commas and semicolons", () => {
    const { rows, errors } = parseInviteCsv("email,name\nAna@Mail.com,Ana García\n\nluis@mail.com;Luis\nbad-email,X\nana@mail.com,Dup");
    expect(rows).toEqual([
      { email: "ana@mail.com", name: "Ana García" },
      { email: "luis@mail.com", name: "Luis" },
    ]);
    expect(errors.map((e) => e.error)).toEqual(["Email no válido", "Duplicado en el fichero"]);
  });
});

describe("effectiveStatus", () => {
  const now = new Date("2026-12-04T12:00:00Z");
  it("expires pending/opened invites past expiresAt", () => {
    expect(effectiveStatus({ status: "PENDING", expiresAt: new Date("2026-12-01") }, now)).toBe("EXPIRED");
    expect(effectiveStatus({ status: "OPENED", expiresAt: new Date("2026-12-31") }, now)).toBe("OPENED");
    expect(effectiveStatus({ status: "CONNECTED", expiresAt: new Date("2026-12-01") }, now)).toBe("CONNECTED");
    expect(effectiveStatus({ status: "REVOKED", expiresAt: new Date("2026-12-31") }, now)).toBe("REVOKED");
  });
});
