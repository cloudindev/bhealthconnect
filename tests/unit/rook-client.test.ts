import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { revokeSource } from "@/lib/rook/client";

beforeEach(() => {
  Object.assign(process.env, { ROOK_CLIENT_UUID: "client", ROOK_SECRET_KEY: "secret", ROOK_ENV: "sandbox", ROOK_MOCK: "false" });
});
afterEach(() => vi.unstubAllGlobals());

const stub = (status: number, body: unknown) => vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify(body), { status })));

describe("revokeSource", () => {
  it("trata el 422 de ROOK (ya revocada o usuario inexistente) como éxito", async () => {
    stub(422, { message: "The users permissions have been revoked or The user does not exist" });
    await expect(revokeSource("8d2c1e0a-0000-4000-8000-000000000000", "Oura")).resolves.toBeUndefined();
  });

  it("propaga otros errores (401)", async () => {
    stub(401, { message: "Unauthorized" });
    await expect(revokeSource("8d2c1e0a-0000-4000-8000-000000000000", "Oura")).rejects.toMatchObject({ status: 401 });
  });
});
