"use client";

import { useId } from "react";
import { usePlayWhenVisible } from "./use-play";
import { ecgPath } from "./utils";

/**
 * Esfera de anillos que "respiran" con un trazo de ECG que se dibuja en bucle.
 * Bucles en CSS (compositor, sin JS por frame), pausados fuera de pantalla.
 */
export function PulseOrb({ className }: { className?: string }) {
  const id = useId().replace(/:/g, "");
  const [ref, play] = usePlayWhenVisible<HTMLDivElement>();
  const rings = [70, 100, 130, 160, 190];
  const ecg = ecgPath(30, 370, 200, 1);

  return (
    <div ref={ref} data-play={play} className={className}>
      <svg viewBox="0 0 400 400" className="h-auto w-full" role="img" aria-label="Pulso de datos de salud">
        <defs>
          <radialGradient id={`core-${id}`} cx="50%" cy="45%" r="50%">
            <stop offset="0%" stopColor="var(--brand)" stopOpacity="0.55" />
            <stop offset="60%" stopColor="var(--brand-2)" stopOpacity="0.12" />
            <stop offset="100%" stopColor="var(--bg)" stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`ecg-${id}`} x1="0" x2="1">
            <stop offset="0%" stopColor="var(--brand)" stopOpacity="0" />
            <stop offset="25%" stopColor="var(--brand)" />
            <stop offset="75%" stopColor="var(--brand-2)" />
            <stop offset="100%" stopColor="var(--brand-2)" stopOpacity="0" />
          </linearGradient>
        </defs>

        <circle cx="200" cy="200" r="200" fill={`url(#core-${id})`} />

        {rings.map((r, i) => (
          <circle
            key={r}
            cx="200"
            cy="200"
            r={r}
            fill="none"
            stroke={i % 2 ? "var(--brand-2)" : "var(--brand)"}
            strokeOpacity={0.28 - i * 0.04}
            className="loop loop-breathe"
            style={{ animationDelay: `${i * 0.45}s` }}
          />
        ))}

        <circle cx="200" cy="200" r="46" fill="var(--surface)" stroke="var(--border)" />
        <circle cx="200" cy="200" r="46" fill="none" stroke="var(--brand)" strokeOpacity="0.5" className="loop loop-ping" style={{ animationDuration: "3s" }} />

        {/* halo del trazo: un trazo ancho y tenue en vez de un filtro de desenfoque */}
        <path d={ecg} pathLength={1} fill="none" stroke={`url(#ecg-${id})`} strokeOpacity="0.25" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" className="loop loop-draw" />
        <path d={ecg} pathLength={1} fill="none" stroke={`url(#ecg-${id})`} strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" className="loop loop-draw" />
      </svg>
    </div>
  );
}
