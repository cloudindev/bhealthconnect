import { describe, expect, it } from "vitest";
import { canAccess, roleForEmail } from "@/lib/auth/guards";
import { safeNext } from "@/lib/auth/redirect";

describe("permissions", () => {
  const alice = { id: "a", role: "USER" as const };
  const admin = { id: "z", role: "ADMIN" as const };

  it("a user can only access their own resources", () => {
    expect(canAccess(alice, "a")).toBe(true);
    expect(canAccess(alice, "b")).toBe(false);
    expect(canAccess(alice, null)).toBe(false);
  });

  it("admins only access others when explicitly allowed", () => {
    expect(canAccess(admin, "a")).toBe(false);
    expect(canAccess(admin, "a", true)).toBe(true);
    expect(canAccess(alice, "b", true)).toBe(false);
  });

  it("assigns ADMIN role from ADMIN_EMAILS case-insensitively", () => {
    expect(roleForEmail("Boss@Biow.es ", ["boss@biow.es"])).toBe("ADMIN");
    expect(roleForEmail("user@biow.es", ["boss@biow.es"])).toBe("USER");
  });
});

describe("safeNext", () => {
  it("only allows internal paths", () => {
    expect(safeNext("/app/sueno")).toBe("/app/sueno");
    expect(safeNext("//evil.com")).toBe("/app");
    expect(safeNext("https://evil.com")).toBe("/app");
    expect(safeNext("/\\evil.com")).toBe("/app");
    expect(safeNext(undefined, "/x")).toBe("/x");
  });
});
