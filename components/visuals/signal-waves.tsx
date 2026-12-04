"use client";

import { cn } from "@/lib/utils";
import { usePlayWhenVisible } from "./use-play";
import { sinePath } from "./utils";

const WAVES = [
  { amp: 28, len: 420, color: "var(--brand)", opacity: 0.35, dur: 26, width: 1.25 },
  { amp: 18, len: 300, color: "var(--brand-2)", opacity: 0.28, dur: 19, width: 1 },
  { amp: 40, len: 600, color: "var(--brand)", opacity: 0.14, dur: 34, width: 1 },
  { amp: 10, len: 200, color: "var(--text)", opacity: 0.08, dur: 14, width: 1 },
];

/** Ondas sinusoidales superpuestas que se desplazan lentamente (fondo de secciones). */
export function SignalWaves({ className }: { className?: string }) {
  const [ref, play] = usePlayWhenVisible<HTMLDivElement>();
  return (
    <div ref={ref} data-play={play} className={cn("pointer-events-none overflow-hidden", className)} aria-hidden>
      <svg viewBox="0 0 1200 200" preserveAspectRatio="none" className="h-full w-full">
        {WAVES.map((w, i) => {
          // 2× de ancho y longitud de onda que divide 1200 → desplazar -1200 es un bucle perfecto
          const len = 1200 / Math.round(1200 / w.len);
          return (
            <path
              key={i}
              d={sinePath({ width: 2400, height: 200, amplitude: w.amp, wavelength: len, step: 10 })}
              fill="none"
              stroke={w.color}
              strokeOpacity={w.opacity}
              strokeWidth={w.width}
              vectorEffect="non-scaling-stroke"
              className="loop loop-wave"
              style={{ ["--dur" as string]: `${w.dur}s` }}
            />
          );
        })}
      </svg>
    </div>
  );
}
