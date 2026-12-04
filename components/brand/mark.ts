/**
 * Geometría de la marca de biow: tres anillos de progreso concéntricos
 * (exterior teal dominante, medio amarillo, interior naranja). Se usa en el
 * logo, la imagen OG y el favicon (app/icon.svg, generado con estos valores),
 * así que los arcos se dan como trazados explícitos (sin pathLength), que
 * funcionan igual en el navegador y en next/og.
 */

export const MARK_RINGS = [
  { r: 10.2, frac: 0.8, color: "#3DDBB8", color2: "#1FB89A" },
  { r: 6.5, frac: 0.68, color: "#FFD166", color2: "#FFD166" },
  { r: 2.8, frac: 0.6, color: "#FF9F43", color2: "#FF9F43" },
] as const;

export const MARK_STROKE = 2.3;

/** Arco desde las 12 en sentido horario que cubre `frac` (0–1) de la circunferencia. */
export function arcPath(cx: number, cy: number, r: number, frac: number): string {
  const a = frac * 2 * Math.PI - Math.PI / 2;
  const x = cx + r * Math.cos(a);
  const y = cy + r * Math.sin(a);
  const large = frac > 0.5 ? 1 : 0;
  return `M${cx} ${cy - r} A${r} ${r} 0 ${large} 1 ${x.toFixed(3)} ${y.toFixed(3)}`;
}
