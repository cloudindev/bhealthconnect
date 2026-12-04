"use client";

import { motion, useReducedMotion } from "motion/react";
import { useId } from "react";
import { cn } from "@/lib/utils";
import { ecgPath } from "./utils";

/** Esfera de anillos que "respiran" con un trazo de ECG que se dibuja en bucle. */
export function PulseOrb({ className }: { className?: string }) {
  const reduce = useReducedMotion();
  const id = useId().replace(/:/g, "");
  const rings = [70, 100, 130, 160, 190];

  return (
    <svg viewBox="0 0 400 400" className={cn("h-auto w-full", className)} role="img" aria-label="Pulso de datos de salud">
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
        <filter id={`glow-${id}`} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="4" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      <circle cx="200" cy="200" r="200" fill={`url(#core-${id})`} />

      {rings.map((r, i) => (
        <motion.circle
          key={r}
          cx="200"
          cy="200"
          r={r}
          fill="none"
          stroke={i % 2 ? "var(--brand-2)" : "var(--brand)"}
          strokeOpacity={0.28 - i * 0.04}
          strokeWidth={1}
          style={{ transformOrigin: "200px 200px", transformBox: "view-box" }}
          animate={reduce ? undefined : { scale: [1, 1.055, 1], opacity: [0.9, 0.45, 0.9] }}
          transition={{ duration: 5.5, delay: i * 0.45, repeat: Infinity, ease: "easeInOut" }}
        />
      ))}

      <circle cx="200" cy="200" r="46" fill="var(--surface)" stroke="var(--border)" />
      <motion.circle
        cx="200"
        cy="200"
        r="46"
        fill="none"
        stroke="var(--brand)"
        strokeOpacity="0.6"
        style={{ transformOrigin: "200px 200px", transformBox: "view-box" }}
        animate={reduce ? undefined : { scale: [1, 1.12, 1], opacity: [0.7, 0, 0.7] }}
        transition={{ duration: 2.4, repeat: Infinity, ease: "easeOut" }}
      />

      <motion.path
        d={ecgPath(30, 370, 200, 1)}
        fill="none"
        stroke={`url(#ecg-${id})`}
        strokeWidth="2.25"
        strokeLinecap="round"
        strokeLinejoin="round"
        filter={`url(#glow-${id})`}
        initial={{ pathLength: reduce ? 1 : 0, opacity: 1 }}
        animate={reduce ? { pathLength: 1 } : { pathLength: [0, 1, 1], opacity: [1, 1, 0] }}
        transition={reduce ? undefined : { duration: 3.2, times: [0, 0.7, 1], repeat: Infinity, ease: "easeInOut", repeatDelay: 0.4 }}
      />
    </svg>
  );
}
