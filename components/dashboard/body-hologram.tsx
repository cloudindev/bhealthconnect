import { useId } from "react";
import { cn } from "@/lib/utils";

/**
 * Figura holográfica del Inicio. Silueta paramétrica (mujer, hombre o neutra si el
 * usuario no lo ha indicado: ROOK no envía el sexo) cuyas proporciones cambian con el IMC.
 * `focus` resalta la zona del widget seleccionado (corazón, cabeza, piernas…).
 */
export type BodyFigure = "female" | "male" | null;
export type Focus = "sleep" | "hr" | "hrv" | "steps" | "recovery" | "stress" | "body";

const HOLO = "#5fd4ff";
const CX = 120;

type Shape = { sh: number; chest: number; bust: number; waist: number; hip: number; knee: number; calf: number; ankle: number; neck: number; headRx: number; headRy: number; arm: number; fore: number };

const BASE: Record<"female" | "male", Shape> = {
  male: { sh: 47, chest: 40, bust: 0, waist: 31, hip: 33, knee: 9.5, calf: 11, ankle: 5.5, neck: 9.5, headRx: 18, headRy: 23, arm: 10, fore: 7.5 },
  female: { sh: 39, chest: 34, bust: 4.5, waist: 25.5, hip: 38, knee: 9.5, calf: 10.5, ankle: 5, neck: 8, headRx: 17, headRy: 22, arm: 8.5, fore: 6.5 },
};

function shapeFor(figure: BodyFigure, bmi: number | null): Shape {
  const s: Shape =
    figure === null
      ? (Object.fromEntries(Object.keys(BASE.male).map((k) => [k, (BASE.male[k as keyof Shape] + BASE.female[k as keyof Shape]) / 2])) as Shape)
      : { ...BASE[figure] };
  // IMC 22 = proporciones base; más IMC ensancha sobre todo cintura y cadera
  const k = bmi === null ? 0 : Math.max(-0.3, Math.min(0.9, (bmi - 22) / 10));
  s.waist *= 1 + 0.95 * k;
  s.hip *= 1 + 0.5 * k;
  s.chest *= 1 + 0.4 * k;
  s.arm *= 1 + 0.45 * k;
  s.fore *= 1 + 0.3 * k;
  s.calf *= 1 + 0.35 * k;
  s.sh *= 1 + 0.12 * k;
  return s;
}

/** Curva suave cerrada (Catmull-Rom → Bézier) por los puntos. */
function smooth(pts: Array<[number, number]>, closed = true): string {
  const n = pts.length;
  const p = (i: number) => pts[closed ? (i + n) % n : Math.max(0, Math.min(n - 1, i))];
  let d = `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const [p0, p1, p2, p3] = [p(i - 1), p(i), p(i + 1), p(i + 2)];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${c1[0].toFixed(1)},${c1[1].toFixed(1)} ${c2[0].toFixed(1)},${c2[1].toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
  }
  return closed ? `${d} Z` : d;
}

const mirror = (pts: Array<[number, number]>): Array<[number, number]> => pts.map(([x, y]) => [2 * CX - x, y]);

function geometry(s: Shape) {
  const R = (dx: number, y: number): [number, number] => [CX + dx, y];
  const torsoRight: Array<[number, number]> = [
    R(s.neck, 66),
    R(s.neck + 1, 82),
    R(s.sh - 11, 88),
    R(s.sh, 99),
    R(s.chest + 1, 122),
    ...(s.bust > 0 ? [R(s.chest + s.bust, 142), R(s.chest - 1, 158)] : [R(s.chest, 145)]),
    R(s.waist, 190),
    R(s.hip, 230),
    R(s.hip - 2, 254),
    R(s.hip * 0.45, 268),
  ];
  const torso = smooth([...torsoRight, ...mirror(torsoRight).reverse()]);

  const thigh = s.hip * 0.5 - 0.5;
  const lx = thigh + 1.8;
  const legRight: Array<[number, number]> = [
    R(lx - thigh * 0.95, 232),
    R(lx + thigh, 236),
    R(lx + thigh * 0.92, 292),
    R(lx + s.knee + 1, 352),
    R(lx + s.calf + 1.5, 386),
    R(lx + s.ankle + 0.5, 438),
    R(lx + s.ankle + 7, 452),
    R(lx + s.ankle + 6, 459),
    R(lx - s.ankle - 1, 459),
    R(lx - s.ankle, 440),
    R(lx - s.calf + 2.5, 388),
    R(lx - s.knee, 352),
    R(lx - thigh * 0.85, 292),
    R(lx - thigh * 0.95, 262),
  ];
  const legs = [smooth(legRight), smooth(mirror(legRight))];

  // Brazos en ligera "A", de hombro a mano
  const ax = s.sh - 5;
  const armRight: Array<[number, number]> = [
    R(ax + s.arm, 98),
    R(ax + s.arm + 9, 140),
    R(ax + 9 + s.fore, 178),
    R(ax + 16 + s.fore * 0.8, 238),
    R(ax + 18 + 5, 252),
    R(ax + 20, 274),
    R(ax + 14, 270),
    R(ax + 14 - 4, 248),
    R(ax + 14 - s.fore * 0.7, 238),
    R(ax + 7 - s.fore, 180),
    R(ax - s.arm * 0.6, 132),
  ];
  const arms = [smooth(armRight), smooth(mirror(armRight))];
  return { torso, legs, arms, lx, thigh };
}

const HEART = "M0 6C-7-1-12-5-12-10.5-12-15-8.6-18-5-18c2.2 0 4 1.1 5 3 1-1.9 2.8-3 5-3 3.6 0 7 3 7 7.5C12-5 7-1 0 6Z";

export function BodyHologram({
  figure,
  bmi,
  heightCm,
  focus,
  bpm,
  className,
}: {
  figure: BodyFigure;
  bmi: number | null;
  heightCm: number | null;
  focus: Focus | null;
  bpm: number | null;
  className?: string;
}) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const s = shapeFor(figure, bmi);
  const g = geometry(s);
  const id = (n: string) => `${n}-${uid}`;
  const shapes = (
    <>
      <ellipse cx={CX} cy={44} rx={s.headRx} ry={s.headRy} />
      <path d={g.torso} />
      {g.legs.map((d) => (
        <path key={d} d={d} />
      ))}
      {g.arms.map((d) => (
        <path key={d} d={d} />
      ))}
    </>
  );
  const beat = `${(60 / Math.max(40, Math.min(150, bpm ?? 62))).toFixed(2)}s`;
  const heartX = CX + 11;
  const heartY = 142;

  return (
    <svg viewBox="0 0 240 480" className={cn("h-full w-full overflow-visible", className)} aria-hidden>
      <defs>
        <clipPath id={id("body")}>{shapes}</clipPath>
        <linearGradient id={id("fill")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={HOLO} stopOpacity="0.34" />
          <stop offset="60%" stopColor={HOLO} stopOpacity="0.14" />
          <stop offset="100%" stopColor="#3ddbb8" stopOpacity="0.22" />
        </linearGradient>
        <linearGradient id={id("scan")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={HOLO} stopOpacity="0" />
          <stop offset="85%" stopColor={HOLO} stopOpacity="0.45" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0.9" />
        </linearGradient>
        <pattern id={id("lines")} width="4" height="4" patternUnits="userSpaceOnUse">
          <rect width="4" height="1" fill={HOLO} opacity="0.28" />
        </pattern>
        <radialGradient id={id("floor")}>
          <stop offset="0%" stopColor={HOLO} stopOpacity="0.5" />
          <stop offset="100%" stopColor={HOLO} stopOpacity="0" />
        </radialGradient>
        {/* Contorno de la unión de todas las piezas, con brillo */}
        <filter id={id("edge")} x="-10%" y="-10%" width="120%" height="120%">
          <feMorphology in="SourceAlpha" operator="dilate" radius="1.1" result="d" />
          <feComposite in="d" in2="SourceAlpha" operator="out" result="o" />
          <feFlood floodColor={HOLO} />
          <feComposite in2="o" operator="in" result="line" />
          <feGaussianBlur in="line" stdDeviation="2.5" result="glow" />
          <feMerge>
            <feMergeNode in="glow" />
            <feMergeNode in="line" />
          </feMerge>
        </filter>
        <filter id={id("blur")} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="6" />
        </filter>
      </defs>

      {/* Plataforma */}
      <ellipse cx={CX} cy={462} rx={70} ry={12} fill={`url(#${id("floor")})`} />
      <ellipse cx={CX} cy={462} rx={56} ry={9} fill="none" stroke={HOLO} strokeOpacity="0.5" strokeWidth="1" />
      <ellipse cx={CX} cy={462} rx={56} ry={9} fill="none" stroke={HOLO} strokeWidth="1" className="origin-center animate-[holo-ripple_3.2s_ease-out_infinite] [transform-box:fill-box] motion-reduce:hidden" />

      {/* Aura */}
      <g fill={HOLO} opacity={focus === "recovery" ? 0.35 : 0.12} filter={`url(#${id("blur")})`} className="transition-opacity duration-500">
        {shapes}
      </g>

      {/* Cuerpo: relleno, líneas de escaneo y contorno */}
      <g clipPath={`url(#${id("body")})`}>
        <rect width="240" height="480" fill={`url(#${id("fill")})`} />
        <rect width="240" height="480" fill={`url(#${id("lines")})`} />
        {/* Cortes horizontales tipo malla */}
        {[100, 130, 160, 190, 220, 250, 290, 330, 370, 410].map((y) => (
          <ellipse key={y} cx={CX} cy={y} rx={70} ry={4} fill="none" stroke={HOLO} strokeOpacity="0.22" strokeWidth="0.6" />
        ))}
        <line x1={CX} y1={20} x2={CX} y2={265} stroke={HOLO} strokeOpacity="0.18" strokeWidth="0.6" />
        <rect y={-60} width="240" height="60" fill={`url(#${id("scan")})`} opacity="0.55" className="animate-[holo-scan_5s_linear_infinite] motion-reduce:hidden" />
        {focus === "recovery" && <rect width="240" height="480" fill="#3ddbb8" opacity="0.18" className="animate-[holo-glow_2.4s_ease-in-out_infinite]" />}
        {focus === "body" && <rect width="240" height="480" fill={HOLO} opacity="0.12" />}
      </g>
      <g fill="#000" filter={`url(#${id("edge")})`}>{shapes}</g>

      {/* ── Zonas destacadas ── */}
      {(focus === "hr" || focus === "hrv") && (
        <g>
          <circle cx={heartX} cy={heartY - 6} r={16} fill="none" stroke={focus === "hr" ? "var(--m-heart)" : "var(--m-hrv)"} strokeWidth="1" className="origin-center animate-[holo-ripple_var(--beat)_ease-out_infinite] [transform-box:fill-box] motion-reduce:hidden" style={{ ["--beat" as string]: beat }} />
          <g transform={`translate(${heartX} ${heartY})`}>
            <path d={HEART} fill={focus === "hr" ? "var(--m-heart)" : "var(--m-hrv)"} opacity="0.35" filter={`url(#${id("blur")})`} transform="scale(1.6)" />
            <path
              d={HEART}
              fill={focus === "hr" ? "var(--m-heart)" : "var(--m-hrv)"}
              stroke="#fff"
              strokeOpacity="0.6"
              strokeWidth="0.6"
              className="origin-center animate-[holo-beat_var(--beat)_ease-in-out_infinite] [transform-box:fill-box] motion-reduce:animate-none"
              style={{ ["--beat" as string]: beat }}
            />
          </g>
        </g>
      )}
      {(focus === "sleep" || focus === "stress") && (
        <g>
          <ellipse cx={CX} cy={40} rx={s.headRx - 2} ry={s.headRy - 4} fill={focus === "sleep" ? "var(--m-sleep)" : "var(--warn)"} opacity="0.5" filter={`url(#${id("blur")})`} className="animate-[holo-glow_2.4s_ease-in-out_infinite]" />
          <path
            d={`M${CX - 9} 34c4-5 14-5 18 0M${CX - 11} 42c5-4 17-4 22 0M${CX - 8} 50c4-3 12-3 16 0`}
            fill="none"
            stroke={focus === "sleep" ? "var(--m-sleep)" : "var(--warn)"}
            strokeWidth="1.2"
            strokeLinecap="round"
          />
          {focus === "sleep" ? (
            <g fill="var(--m-sleep)" fontFamily="ui-sans-serif, system-ui" fontWeight="600">
              <text x={CX + 24} y={22} fontSize="11" className="animate-[holo-float_3s_ease-in-out_infinite] motion-reduce:animate-none">z</text>
              <text x={CX + 33} y={10} fontSize="14" className="animate-[holo-float_3s_ease-in-out_0.8s_infinite] motion-reduce:animate-none">z</text>
            </g>
          ) : (
            // Estrés: columna / sistema nervioso
            <path
              d={`M${CX} 68V250M${CX} 110l-18 14M${CX} 110l18 14M${CX} 160l-16 12M${CX} 160l16 12M${CX} 210l-14 12M${CX} 210l14 12`}
              fill="none"
              stroke="var(--warn)"
              strokeWidth="1.4"
              strokeLinecap="round"
              strokeDasharray="4 5"
              className="animate-[holo-flow_1.2s_linear_infinite] motion-reduce:animate-none"
            />
          )}
        </g>
      )}
      {focus === "steps" && (
        <g clipPath={`url(#${id("body")})`}>
          <rect x="0" y="236" width="240" height="230" fill="var(--m-activity)" opacity="0.25" />
          {[-1, 1].map((side) => (
            <line
              key={side}
              x1={CX + side * g.lx}
              y1={450}
              x2={CX + side * g.lx}
              y2={240}
              stroke="var(--m-activity)"
              strokeWidth="2"
              strokeDasharray="6 10"
              className="animate-[holo-flow_0.9s_linear_infinite] motion-reduce:animate-none"
            />
          ))}
        </g>
      )}
      {focus === "body" && (
        <g stroke={HOLO} strokeWidth="0.8" fill="none" opacity="0.9">
          {[
            [s.sh, 99],
            [s.waist, 190],
            [s.hip, 230],
          ].map(([w, y]) => (
            <g key={y}>
              <line x1={CX - w} y1={y} x2={CX + w} y2={y} strokeDasharray="2 2" />
              <line x1={CX - w} y1={y - 3} x2={CX - w} y2={y + 3} />
              <line x1={CX + w} y1={y - 3} x2={CX + w} y2={y + 3} />
            </g>
          ))}
        </g>
      )}

      {/* Regla de altura */}
      <g stroke={HOLO} strokeOpacity={focus === "body" ? 0.9 : 0.4} fill={HOLO} className="transition-opacity">
        <line x1={14} y1={21} x2={14} y2={459} strokeWidth="0.8" />
        {Array.from({ length: 23 }, (_, i) => 21 + (i * (459 - 21)) / 22).map((y, i) => (
          <line key={y} x1={14} y1={y} x2={i % 5 === 0 ? 22 : 18} y2={y} strokeWidth="0.8" />
        ))}
        <line x1={14} y1={21} x2={CX - s.headRx - 4} y2={21} strokeWidth="0.6" strokeDasharray="2 3" />
        {heightCm !== null && (
          <text x={26} y={16} fontSize="11" stroke="none" fillOpacity={0.95} fontFamily="ui-monospace, monospace">
            {Math.round(heightCm)} cm
          </text>
        )}
      </g>
    </svg>
  );
}
