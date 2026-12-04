"use client";

import { cn } from "@/lib/utils";
import { BiowOutline } from "./biow-outline";
import { usePlayWhenVisible } from "./use-play";

/**
 * Icono del biow: la silueta vectorial del hero sobre ondas que se expanden
 * (las mismas del emisor de BiowDevice). `stroke` en unidades del dibujo:
 * más alto cuanto más pequeño se muestra.
 */
export function BiowIcon({ className, active = false, stroke = 6 }: { className?: string; active?: boolean; stroke?: number }) {
  const [ref, play] = usePlayWhenVisible<HTMLDivElement>();
  return (
    <div ref={ref} data-play={play} aria-hidden className={cn("relative grid shrink-0 place-items-center overflow-hidden rounded-lg border bg-surface-2/60", className)}>
      <svg viewBox="0 0 100 100" className="absolute inset-0 size-full">
        <circle cx="50" cy="50" r="40" fill="var(--brand)" opacity={active ? 0.08 : 0.04} />
        {[0, 1, 2].map((i) => (
          <circle
            key={i}
            cx="50"
            cy="50"
            r="20"
            fill="none"
            stroke="var(--brand)"
            strokeWidth="1"
            vectorEffect="non-scaling-stroke"
            strokeOpacity={active ? 0.9 : 0.55}
            className="loop loop-ping"
            style={{ animationDelay: `${i * 0.8}s` }}
          />
        ))}
      </svg>
      <BiowOutline className="relative w-[58%]" stroke={stroke} />
    </div>
  );
}
