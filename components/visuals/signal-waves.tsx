"use client";

import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";
import { sinePath } from "./utils";

const WAVES = [
  { amp: 28, len: 420, color: "var(--brand)", opacity: 0.35, dur: 26, width: 1.25 },
  { amp: 18, len: 300, color: "var(--brand-2)", opacity: 0.28, dur: 19, width: 1 },
  { amp: 40, len: 600, color: "var(--brand)", opacity: 0.14, dur: 34, width: 1 },
  { amp: 10, len: 200, color: "var(--text)", opacity: 0.08, dur: 14, width: 1 },
];

/** Ondas sinusoidales superpuestas que se desplazan lentamente (fondo de secciones). */
export function SignalWaves({ className }: { className?: string }) {
  const reduce = useReducedMotion();
  return (
    <div className={cn("pointer-events-none overflow-hidden", className)} aria-hidden>
      <svg viewBox="0 0 1200 200" preserveAspectRatio="none" className="h-full w-full">
        {WAVES.map((w, i) => {
          // El trazado mide 2× el ancho y una longitud de onda entera divide 1200,
          // así el desplazamiento de -1200 es un bucle perfecto.
          const len = 1200 / Math.round(1200 / w.len);
          return (
            <motion.path
              key={i}
              d={sinePath({ width: 2400, height: 200, amplitude: w.amp, wavelength: len, step: 10 })}
              fill="none"
              stroke={w.color}
              strokeOpacity={w.opacity}
              strokeWidth={w.width}
              vectorEffect="non-scaling-stroke"
              animate={reduce ? undefined : { x: [0, -1200] }}
              transition={{ duration: w.dur, repeat: Infinity, ease: "linear" }}
            />
          );
        })}
      </svg>
    </div>
  );
}
