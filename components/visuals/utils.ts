/** Genera un trazado sinusoidal (para SignalWaves y microilustraciones). */
export function sinePath({
  width,
  height,
  amplitude,
  wavelength,
  phase = 0,
  step = 12,
}: {
  width: number;
  height: number;
  amplitude: number;
  wavelength: number;
  phase?: number;
  step?: number;
}): string {
  const mid = height / 2;
  let d = "";
  for (let x = 0; x <= width; x += step) {
    const y = mid + amplitude * Math.sin(((x + phase) / wavelength) * Math.PI * 2);
    d += `${x === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)} `;
  }
  return d.trim();
}

/** Trazado de ECG estilizado centrado en (x0..x1, y). */
export function ecgPath(x0: number, x1: number, y: number, scale = 1): string {
  const w = x1 - x0;
  const c = x0 + w * 0.42;
  const s = scale;
  return [
    `M${x0} ${y}`,
    `H${c - 34 * s}`,
    `l6 ${-6 * s} l6 ${6 * s}`,
    `H${c - 10 * s}`,
    `l5 ${10 * s}`,
    `l9 ${-62 * s}`,
    `l10 ${86 * s}`,
    `l7 ${-34 * s}`,
    `H${c + 40 * s}`,
    `q8 ${-14 * s} 16 0`,
    `H${x1}`,
  ].join(" ");
}
