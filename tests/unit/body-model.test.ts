import { describe, expect, it } from "vitest";
import { bodyModel, sampleHeart, sampleSurface, sdBody } from "@/components/dashboard/hologram/body-model";

describe("holograma: modelo 3D del cuerpo", () => {
  it("muestrea puntos sobre la superficie, con normales unitarias", () => {
    const m = bodyModel("male", 23);
    const s = sampleSurface(m, 3000);
    expect(s.n).toBeGreaterThan(2500);
    for (let i = 0; i < s.n; i += 97) {
      const [x, y, z] = [s.positions[i * 3], s.positions[i * 3 + 1], s.positions[i * 3 + 2]];
      expect(Math.abs(sdBody(m, x, y, z))).toBeLessThan(0.004);
      expect(Math.hypot(s.normals[i * 3], s.normals[i * 3 + 1], s.normals[i * 3 + 2])).toBeCloseTo(1, 3);
      expect(y).toBeGreaterThan(-0.01);
      expect(y).toBeLessThan(m.height + 0.01);
    }
  });

  it("es determinista y simétrico", () => {
    const a = sampleSurface(bodyModel("female", 21), 500);
    const b = sampleSurface(bodyModel("female", 21), 500);
    expect(Array.from(a.positions)).toEqual(Array.from(b.positions));
    const m = bodyModel(null, null);
    expect(sdBody(m, 0.2, 1.2, 0)).toBeCloseTo(sdBody(m, -0.2, 1.2, 0), 6);
  });

  it("el IMC ensancha la cintura y la figura cambia la cadera", () => {
    // por detrás (z < 0), donde no llegan los brazos
    const width = (m: ReturnType<typeof bodyModel>, y: number) => {
      let x = 0;
      while (sdBody(m, x, y, -0.065) < 0) x += 0.001;
      return x;
    };
    // la cintura se mide de frente (profundidad), lejos de los brazos
    const depth = (m: ReturnType<typeof bodyModel>, y: number) => {
      let z = 0;
      while (sdBody(m, 0, y, z) < 0) z += 0.001;
      return z;
    };
    expect(depth(bodyModel("male", 32), 1.13)).toBeGreaterThan(depth(bodyModel("male", 20), 1.13) + 0.03);
    expect(width(bodyModel("female", 22), 0.96)).toBeGreaterThan(width(bodyModel("male", 22), 0.96));
  });

  it("genera el corazón", () => {
    expect(sampleHeart(300).length).toBeGreaterThan(600);
  });
});
