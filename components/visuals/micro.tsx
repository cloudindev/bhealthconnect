"use client";

import { useId } from "react";
import { m, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";
import { usePlayWhenVisible } from "./use-play";
import { ecgPath } from "./utils";

/** Arco de sueño: se dibuja hasta `value` (0–1) con una luna. */
export function SleepArc({ value = 0.82, className }: { value?: number; className?: string }) {
  const reduce = useReducedMotion();
  const id = useId().replace(/:/g, "");
  const d = "M14 70 A 56 56 0 0 1 126 70";
  return (
    <svg viewBox="0 0 140 84" className={cn("h-auto w-full", className)} aria-hidden>
      <defs>
        <linearGradient id={`sa-${id}`} x1="0" x2="1">
          <stop offset="0%" stopColor="var(--m-deep)" />
          <stop offset="55%" stopColor="var(--m-sleep)" />
          <stop offset="100%" stopColor="var(--m-rem)" />
        </linearGradient>
      </defs>
      <path d={d} fill="none" stroke="var(--border)" strokeWidth="8" strokeLinecap="round" />
      <m.path
        d={d}
        fill="none"
        stroke={`url(#sa-${id})`}
        strokeWidth="8"
        strokeLinecap="round"
        initial={{ pathLength: reduce ? value : 0 }}
        whileInView={{ pathLength: value }}
        viewport={{ once: true }}
        transition={{ duration: 1.4, ease: [0.22, 1, 0.36, 1] }}
      />
      <path d="M70 40a12 12 0 1 0 12 16 10 10 0 0 1-12-16z" fill="var(--text)" fillOpacity="0.85" className="loop loop-blink" />
    </svg>
  );
}

/** Línea de corazón: ECG pequeño en bucle. */
export function HeartLine({ className }: { className?: string }) {
  const [ref, play] = usePlayWhenVisible<HTMLDivElement>();
  const id = useId().replace(/:/g, "");
  return (
    <div ref={ref} data-play={play} className={className}>
      <svg viewBox="0 0 160 80" className="h-auto w-full" aria-hidden>
        <defs>
          <linearGradient id={`hl-${id}`} x1="0" x2="1">
            <stop offset="0%" stopColor="var(--m-hrv)" />
            <stop offset="100%" stopColor="var(--m-heart)" />
          </linearGradient>
        </defs>
        <path d={ecgPath(0, 160, 48, 0.55)} fill="none" stroke="var(--border)" strokeWidth="1.5" />
        <path
          d={ecgPath(0, 160, 48, 0.55)}
          pathLength={1}
          fill="none"
          stroke={`url(#hl-${id})`}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="loop loop-draw"
          style={{ ["--dur" as string]: "2.4s" }}
        />
      </svg>
    </div>
  );
}

/** Anillos de pasos: tres anillos de progreso. */
export function StepRings({ values = [0.86, 0.64, 0.42], className }: { values?: number[]; className?: string }) {
  const reduce = useReducedMotion();
  const colors = ["var(--m-activity)", "var(--m-energy)", "var(--m-recovery)"];
  return (
    <svg viewBox="0 0 100 100" className={cn("h-auto w-full -rotate-90", className)} aria-hidden>
      {values.slice(0, 3).map((v, i) => {
        const r = 40 - i * 11;
        return (
          <g key={i}>
            <circle cx="50" cy="50" r={r} fill="none" stroke={`color-mix(in oklab, ${colors[i]} 16%, transparent)`} strokeWidth="7" />
            <m.circle
              cx="50"
              cy="50"
              r={r}
              fill="none"
              stroke={colors[i]}
              strokeWidth="7"
              strokeLinecap="round"
              initial={{ pathLength: reduce ? v : 0 }}
              whileInView={{ pathLength: v }}
              viewport={{ once: true }}
              transition={{ duration: 1.2, delay: i * 0.15, ease: [0.22, 1, 0.36, 1] }}
            />
          </g>
        );
      })}
    </svg>
  );
}

/** Check que se dibuja con muelle al completar acciones. */
export function SuccessCheck({ className, size = 96 }: { className?: string; size?: number }) {
  const reduce = useReducedMotion();
  return (
    <svg viewBox="0 0 96 96" width={size} height={size} className={className} role="img" aria-label="Completado">
      <m.circle
        cx="48"
        cy="48"
        r="44"
        fill="color-mix(in oklab, var(--brand) 12%, transparent)"
        stroke="var(--brand)"
        strokeWidth="2"
        initial={{ pathLength: reduce ? 1 : 0, scale: reduce ? 1 : 0.6 }}
        animate={{ pathLength: 1, scale: 1 }}
        style={{ transformOrigin: "48px 48px", transformBox: "view-box" }}
        transition={{ pathLength: { duration: 0.6, ease: "easeOut" }, scale: { type: "spring", stiffness: 260, damping: 16 } }}
      />
      <m.path
        d="M30 49 l12 12 l24 -26"
        fill="none"
        stroke="var(--brand)"
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={{ pathLength: reduce ? 1 : 0 }}
        animate={{ pathLength: 1 }}
        transition={{ type: "spring", stiffness: 140, damping: 14, delay: reduce ? 0 : 0.45 }}
      />
    </svg>
  );
}
