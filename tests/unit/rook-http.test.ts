import { beforeEach, describe, expect, it } from "vitest";
import { backoffMs, RookError, rookFetch, shouldRetry } from "@/lib/rook/http";

beforeEach(() => {
  process.env.ROOK_CLIENT_UUID = "client";
  process.env.ROOK_SECRET_KEY = "secret";
  process.env.ROOK_ENV = "sandbox";
});

const res = (status: number, body?: unknown, headers: Record<string, string> = {}) =>
  new Response(body === undefined ? null : typeof body === "string" ? body : JSON.stringify(body), { status, headers });

describe("retry policy", () => {
  it("retries only 429, 5xx and network errors", () => {
    expect([0, 429, 500, 503].every(shouldRetry)).toBe(true);
    expect([400, 401, 403, 404, 422].some(shouldRetry)).toBe(false);
  });

  it("backs off exponentially and honours Retry-After", () => {
    expect(backoffMs(0, null, () => 0)).toBe(400);
    expect(backoffMs(2, null, () => 0)).toBe(1600);
    expect(backoffMs(10, null, () => 0)).toBe(10_000);
    expect(backoffMs(0, 3)).toBe(3000);
  });
});

describe("rookFetch", () => {
  const noSleep = async () => {};

  it("sends Basic auth and the exact headers", async () => {
    let seen: Headers | null = null;
    let url = "";
    await rookFetch("/api/v1/x", {
      query: { user_id: "u1" },
      sleep: noSleep,
      fetchImpl: async (u, init) => {
        url = String(u);
        seen = new Headers(init?.headers);
        return res(200, { ok: true });
      },
    });
    expect(url).toBe("https://api.rook-connect.review/api/v1/x?user_id=u1");
    expect(seen!.get("authorization")).toBe(`Basic ${Buffer.from("client:secret").toString("base64")}`);
    expect(seen!.get("content-type")).toBe("application/json");
    expect(seen!.get("user-agent")).toBe("biow-health-connect/1.0");
  });

  it("retries 5xx then succeeds", async () => {
    let calls = 0;
    const r = await rookFetch("/x", { sleep: noSleep, fetchImpl: async () => (++calls < 3 ? res(502, "bad") : res(200, { a: 1 })) });
    expect(calls).toBe(3);
    expect(r.data).toEqual({ a: 1 });
  });

  it("does not retry 422 and exposes it as unprocessable", async () => {
    let calls = 0;
    const p = rookFetch("/x", { sleep: noSleep, fetchImpl: async () => (calls++, res(422, { error: "Unprocessable Entity" })) });
    await expect(p).rejects.toBeInstanceOf(RookError);
    await p.catch((e: RookError) => expect(e.unprocessable).toBe(true));
    expect(calls).toBe(1);
  });

  it("maps 204 to null", async () => {
    const r = await rookFetch("/x", { sleep: noSleep, fetchImpl: async () => res(204) });
    expect(r).toEqual({ status: 204, data: null });
  });

  it("gives a hint on the WAF 403 html page", async () => {
    await expect(rookFetch("/x", { sleep: noSleep, fetchImpl: async () => res(403, "<html>403 Forbidden</html>") })).rejects.toThrow(/redirect_url/);
  });

  it("gives up after the retry budget", async () => {
    let calls = 0;
    await expect(rookFetch("/x", { retries: 2, sleep: noSleep, fetchImpl: async () => (calls++, res(500, "x")) })).rejects.toThrow(/500/);
    expect(calls).toBe(3);
  });
});
