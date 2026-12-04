import { describe, expect, it } from "vitest";
import { callAction } from "@/lib/actions/call";
import { deviceBySource, sourceVariants } from "@/lib/devices";

describe("deviceBySource", () => {
  it("reconoce los formatos de ROOK (nombre, snake_case, id)", () => {
    for (const s of ["Apple Health", "apple_health", "apple-health", "APPLE HEALTH"]) expect(deviceBySource(s)?.dataSource).toBe("Apple Health");
    expect(deviceBySource("health_connect")?.dataSource).toBe("Health Connect");
    expect(deviceBySource("oura")?.dataSource).toBe("Oura");
    expect(deviceBySource("desconocido")).toBeUndefined();
  });

  it("sourceVariants incluye las formas guardadas", () => {
    expect(sourceVariants("Apple Health")).toEqual(expect.arrayContaining(["Apple Health", "apple_health", "apple-health"]));
    expect(sourceVariants("Oura")).toEqual(expect.arrayContaining(["Oura", "oura"]));
  });
});

describe("callAction", () => {
  it("devuelve el resultado de la acción", async () => {
    await expect(callAction(async () => ({ ok: true }))).resolves.toEqual({ ok: true });
  });
  it("convierte un fallo (acción de otro despliegue, red) en error amable", async () => {
    const r = await callAction(async () => {
      throw new Error("Failed to find Server Action");
    });
    expect(r.ok).toBe(false);
    expect(r.error).toMatch(/Recarga/);
  });
  it("deja pasar las redirecciones de Next", async () => {
    const redirect = Object.assign(new Error("NEXT_REDIRECT"), { digest: "NEXT_REDIRECT;replace;/;307;" });
    await expect(callAction(async () => Promise.reject(redirect))).rejects.toBe(redirect);
  });
});
