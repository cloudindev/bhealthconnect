/**
 * Modelo 3D procedural del cuerpo para el holograma del Inicio (sin assets externos).
 * El cuerpo es una unión suave de elipsoides y conos redondeados (SDF) con proporciones
 * de mujer, de hombre o intermedias, ajustadas por el IMC. Se muestrean puntos sobre la
 * superficie (con su normal) para dibujarlo como nube de partículas.
 *
 * Unidades en metros: pies en y = 0, mirando hacia +z (la cámara).
 */

export type Figure = "female" | "male" | null;
export type V3 = [number, number, number];

/** `torso`: se funde con más suavidad (tronco continuo, sin "cintura de cacahuete"). */
type Prim =
  | { kind: "ell"; c: V3; r: V3; torso?: boolean }
  | { kind: "cone"; a: V3; b: V3; ra: number; rb: number; torso?: boolean };

export type BodyModel = {
  prims: Prim[];
  /** altura del modelo (m), sin escalar por la altura real */
  height: number;
  hipY: number;
  heart: V3;
  head: V3;
  headR: V3;
  spine: { from: number; to: number; z: number };
};

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export function bodyModel(figure: Figure, bmi: number | null): BodyModel {
  const t = figure === "female" ? 1 : figure === "male" ? 0 : 0.5;
  const P = (m: number, f: number) => lerp(m, f, t);
  // IMC 22 = proporciones base; más IMC ensancha cintura, cadera, muslos y brazos
  const k = bmi === null ? 0 : Math.max(-0.3, Math.min(0.9, (bmi - 22) / 10));
  const w = (v: number, f: number) => v * (1 + f * k);

  const sh = w(P(0.198, 0.16), 0.1);
  const chest: V3 = [
    w(P(0.165, 0.128), 0.35),
    P(0.14, 0.12),
    w(P(0.105, 0.088), 0.4),
  ];
  const waist: V3 = [
    w(P(0.138, 0.106), 0.9),
    P(0.13, 0.12),
    w(P(0.09, 0.08), 1.1),
  ];
  const hip: V3 = [
    w(P(0.142, 0.17), 0.45),
    P(0.1, 0.105),
    w(P(0.095, 0.105), 0.5),
  ];
  const legX = P(0.08, 0.09) * (1 + 0.25 * k);
  const thighR = w(P(0.074, 0.084), 0.5);
  const kneeR = w(P(0.05, 0.047), 0.2);
  const calfR = w(P(0.05, 0.047), 0.3);
  const ankleR = P(0.03, 0.026);
  const armR = w(P(0.05, 0.037), 0.45);
  const elbowR = w(P(0.035, 0.029), 0.3);
  const wristR = P(0.025, 0.021);
  const headR: V3 = [P(0.074, 0.069), P(0.094, 0.09), P(0.09, 0.085)];
  const neckR = P(0.05, 0.041);
  const breastR = P(0, 0.056) * (1 + 0.3 * k);

  const headC: V3 = [0, 1.63, 0.005];
  const prims: Prim[] = [
    { kind: "ell", c: headC, r: headR },
    {
      kind: "cone",
      a: [0, 1.46, -0.005],
      b: [0, 1.56, 0],
      ra: neckR * 1.15,
      rb: neckR,
    },
    // trapecio y hombros
    {
      kind: "cone",
      a: [0, 1.45, -0.012],
      b: [-(sh - 0.03), 1.405, -0.01],
      ra: 0.056,
      rb: 0.05,
      torso: true,
    },
    {
      kind: "cone",
      a: [0, 1.45, -0.012],
      b: [sh - 0.03, 1.405, -0.01],
      ra: 0.056,
      rb: 0.05,
      torso: true,
    },
    {
      kind: "ell",
      c: [0, 1.31, 0],
      r: [chest[0], chest[1] * 1.15, chest[2]],
      torso: true,
    },
    {
      kind: "ell",
      c: [0, 1.13, 0.003],
      r: [waist[0], waist[1] * 1.1, waist[2]],
      torso: true,
    },
    { kind: "ell", c: [0, 0.96, -0.005], r: hip, torso: true },
  ];
  // Dorsales: unen axila, cintura y cadera en una línea continua (forma de V en hombre)
  for (const s of [-1, 1])
    prims.push(
      {
        kind: "cone",
        a: [s * chest[0] * 0.8, 1.35, -0.015],
        b: [s * waist[0] * 0.78, 1.12, -0.005],
        ra: P(0.058, 0.046),
        rb: w(0.05, 0.5),
        torso: true,
      },
      {
        kind: "cone",
        a: [s * waist[0] * 0.78, 1.12, -0.005],
        b: [s * hip[0] * 0.72, 0.97, -0.008],
        ra: w(0.05, 0.5),
        rb: w(P(0.06, 0.068), 0.4),
        torso: true,
      },
    );
  for (const s of [-1, 1]) {
    prims.push(
      // deltoide
      {
        kind: "ell",
        c: [s * (sh - 0.005), 1.385, 0],
        r: [0.058, 0.062, 0.058].map((v) => w(v, 0.3)) as V3,
      },
      // brazo, antebrazo y mano (ligera "A")
      {
        kind: "cone",
        a: [s * (sh - 0.005), 1.38, 0],
        b: [s * (sh + 0.028), 1.1, -0.015],
        ra: armR,
        rb: elbowR,
      },
      {
        kind: "cone",
        a: [s * (sh + 0.028), 1.1, -0.015],
        b: [s * (sh + 0.056), 0.86, 0.015],
        ra: elbowR,
        rb: wristR,
      },
      {
        kind: "ell",
        c: [s * (sh + 0.063), 0.775, 0.02],
        r: [0.022, 0.068, 0.04],
      },
      // glúteo
      {
        kind: "ell",
        c: [s * P(0.062, 0.072), 0.93, -0.045],
        r: [w(P(0.075, 0.088), 0.4), w(0.09, 0.3), w(P(0.07, 0.078), 0.4)],
      },
      // muslo, rodilla, gemelo, tobillo y pie
      {
        kind: "cone",
        a: [s * legX, 0.9, 0],
        b: [s * (legX + 0.004), 0.5, 0.008],
        ra: thighR,
        rb: kneeR,
      },
      {
        kind: "cone",
        a: [s * (legX + 0.004), 0.49, 0.005],
        b: [s * (legX + 0.006), 0.1, -0.012],
        ra: kneeR * 0.98,
        rb: ankleR,
      },
      {
        kind: "ell",
        c: [s * (legX + 0.006), 0.36, -0.022],
        r: [calfR * 0.9, 0.11, calfR * 0.85],
      },
      {
        kind: "cone",
        a: [s * (legX + 0.006), 0.045, -0.025],
        b: [s * (legX + 0.016), 0.025, 0.12],
        ra: 0.032,
        rb: 0.026,
      },
    );
    if (breastR > 0)
      prims.push({
        kind: "ell",
        c: [s * 0.068, 1.3, 0.06],
        r: [breastR, breastR * 0.92, breastR * 0.85],
      });
  }
  return {
    prims,
    height: headC[1] + headR[1],
    hipY: 0.9,
    heart: [0.03, 1.3, 0.025],
    head: headC,
    headR,
    spine: { from: 0.95, to: 1.56, z: -0.06 },
  };
}

// ── SDF ──────────────────────────────────────────────────────────────────────

function sdPrim(p: Prim, x: number, y: number, z: number): number {
  if (p.kind === "ell") {
    const px = (x - p.c[0]) / p.r[0];
    const py = (y - p.c[1]) / p.r[1];
    const pz = (z - p.c[2]) / p.r[2];
    const k0 = Math.hypot(px, py, pz);
    const k1 = Math.hypot(px / p.r[0], py / p.r[1], pz / p.r[2]);
    return k1 === 0 ? -Math.min(...p.r) : (k0 * (k0 - 1)) / k1;
  }
  const bax = p.b[0] - p.a[0];
  const bay = p.b[1] - p.a[1];
  const baz = p.b[2] - p.a[2];
  const pax = x - p.a[0];
  const pay = y - p.a[1];
  const paz = z - p.a[2];
  const h = Math.max(
    0,
    Math.min(
      1,
      (pax * bax + pay * bay + paz * baz) / (bax * bax + bay * bay + baz * baz),
    ),
  );
  return (
    Math.hypot(pax - bax * h, pay - bay * h, paz - baz * h) -
    (p.ra + (p.rb - p.ra) * h)
  );
}

const SMOOTH = 0.035;
const TORSO_SMOOTH = 0.09;
/** Lo máximo que la unión suave abomba la superficie hacia fuera. */
const BULGE = TORSO_SMOOTH * 0.25 + 0.004;

/** Unión suave (smooth min polinómico). */
function smin(a: number, b: number, k: number): number {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
}

export function sdBody(m: BodyModel, x: number, y: number, z: number): number {
  let d = Infinity;
  for (const p of m.prims)
    if (p.torso) d = smin(d, sdPrim(p, x, y, z), TORSO_SMOOTH);
  for (const p of m.prims)
    if (!p.torso) d = smin(d, sdPrim(p, x, y, z), SMOOTH);
  return d;
}

function gradient(m: BodyModel, x: number, y: number, z: number): V3 {
  const e = 0.002;
  // tetraedro: 4 evaluaciones
  const a = sdBody(m, x + e, y - e, z - e);
  const b = sdBody(m, x - e, y - e, z + e);
  const c = sdBody(m, x - e, y + e, z - e);
  const d = sdBody(m, x + e, y + e, z + e);
  const nx = a - b - c + d;
  const ny = -a - b + c + d;
  const nz = -a + b - c + d;
  const l = Math.hypot(nx, ny, nz) || 1;
  return [nx / l, ny / l, nz / l];
}

/** PRNG determinista (mulberry32). */
export function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let r = Math.imul(s ^ (s >>> 15), 1 | s);
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

function area(p: Prim): number {
  if (p.kind === "ell") {
    const [a, b, c] = p.r;
    const q = 1.6075;
    return (
      4 *
      Math.PI *
      (((a * b) ** q + (a * c) ** q + (b * c) ** q) / 3) ** (1 / q)
    );
  }
  const len = Math.hypot(p.b[0] - p.a[0], p.b[1] - p.a[1], p.b[2] - p.a[2]);
  return (
    Math.PI * (p.ra + p.rb) * len + 2 * Math.PI * (p.ra * p.ra + p.rb * p.rb)
  );
}

/**
 * Puntos sobre la superficie de la unión, con su normal. Cada primitiva aporta según
 * su área; se descartan los que caen dentro de otra pieza y el resto se proyecta a la
 * superficie común.
 */
export function sampleSurface(
  m: BodyModel,
  count: number,
  seed = 7,
): { positions: Float32Array; normals: Float32Array; n: number } {
  const rand = rng(seed);
  const areas = m.prims.map(area);
  const total = areas.reduce((a, b) => a + b, 0);
  const positions = new Float32Array(count * 3);
  const normals = new Float32Array(count * 3);
  let n = 0;
  // margen por los descartes
  const budget = m.prims.map((_, i) =>
    Math.ceil((areas[i] / total) * count * 1.9),
  );

  // varias pasadas: lo descartado se repone en proporción al área
  for (let pass = 0; pass < 4 && n < count; pass++) {
    const missing = count - n;
    for (let i = 0; i < m.prims.length && n < count; i++) {
      const p = m.prims[i];
      let kept = 0;
      const want = Math.ceil((areas[i] / total) * missing);
      for (let j = 0; j < budget[i] && kept < want && n < count; j++) {
        let x: number;
        let y: number;
        let z: number;
        // dirección aleatoria uniforme
        const u = rand() * 2 - 1;
        const th = rand() * Math.PI * 2;
        const s = Math.sqrt(1 - u * u);
        const dx = s * Math.cos(th);
        const dy = u;
        const dz = s * Math.sin(th);
        if (p.kind === "ell") {
          x = p.c[0] + dx * p.r[0];
          y = p.c[1] + dy * p.r[1];
          z = p.c[2] + dz * p.r[2];
        } else {
          const h = rand();
          const r = p.ra + (p.rb - p.ra) * h;
          // punto del eje + desplazamiento en dirección aleatoria (las tapas salen solas)
          x = p.a[0] + (p.b[0] - p.a[0]) * h + dx * r;
          y = p.a[1] + (p.b[1] - p.a[1]) * h + dy * r;
          z = p.a[2] + (p.b[2] - p.a[2]) * h + dz * r;
        }
        // dentro de otra pieza (más allá de lo que abomba la unión suave)
        if (sdBody(m, x, y, z) < -BULGE) continue;
        for (let it = 0; it < 3; it++) {
          const d = sdBody(m, x, y, z);
          const g = gradient(m, x, y, z);
          x -= g[0] * d;
          y -= g[1] * d;
          z -= g[2] * d;
        }
        const g = gradient(m, x, y, z);
        positions.set([x, y, z], n * 3);
        normals.set(g, n * 3);
        n++;
        kept++;
      }
    }
  }
  return {
    positions: positions.subarray(0, n * 3),
    normals: normals.subarray(0, n * 3),
    n,
  };
}

/** Puntos de un corazón 3D (superficie de Taubin), centrado en el origen, radio ~1. */
export function sampleHeart(count: number, seed = 11): Float32Array {
  const rand = rng(seed);
  const out = new Float32Array(count * 3);
  let n = 0;
  for (let i = 0; i < count * 60 && n < count; i++) {
    const x = rand() * 3 - 1.5;
    const d = rand() * 3 - 1.5; // profundidad
    const up = rand() * 3 - 1.5;
    const a = x * x + 2.25 * d * d + up * up - 1;
    const f = a * a * a - x * x * up * up * up - 0.1125 * d * d * up * up * up;
    if (f <= 0 && f > -0.12) out.set([x / 1.3, up / 1.3, d / 1.3], 3 * n++);
  }
  return out.subarray(0, n * 3);
}
