"use client";

import { useId } from "react";
import { m, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

/**
 * Silueta en línea fina del regenerador biow (cabezal con pantalla, columna en
 * forma de reloj de arena, base y ruedas). Se dibuja una vez al montar.
 */

const ease = [0.22, 1, 0.36, 1] as const;

const PATHS = [
  // cabezal: barra superior
  "M26 14 H214 a14 14 0 0 1 14 14 v2 a10 10 0 0 1 -10 10 H22 a10 10 0 0 1 -10 -10 v-2 a14 14 0 0 1 14 -14 Z",
  // cabezal: cuerpo inferior, se estrecha hacia abajo
  "M18 40 C22 58 30 72 46 76 H194 C210 72 218 58 222 40",
  // línea de diseño del cabezal
  "M36 58 C78 66 136 66 170 57",
  // columna (reloj de arena, ancha)
  "M67 76 C92 130 92 200 61 258",
  "M173 76 C148 130 148 200 179 258",
  // base
  "M73 256 H167 a18 18 0 0 1 18 18 v0 a18 18 0 0 1 -18 18 H73 a18 18 0 0 1 -18 -18 v0 a18 18 0 0 1 18 -18 Z",
  // ejes de las ruedas
  "M74 292 v7 M166 292 v7",
];

/** `stroke`: grosor de línea en unidades del dibujo (súbelo para usarlo como icono pequeño). */
export function BiowOutline({ className, delay = 0, stroke = 1.4 }: { className?: string; delay?: number; stroke?: number }) {
  const reduce = useReducedMotion();
  // id único: si hay otra copia oculta (display:none), su degradado no se pinta
  const gid = `bo-stroke-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  return (
    <svg viewBox="0 0 240 320" className={cn("h-auto w-full", className)} role="img" aria-label="Dispositivo biow">
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--brand)" />
          <stop offset="100%" stopColor="var(--brand-2)" stopOpacity="0.5" />
        </linearGradient>
      </defs>

      <g fill="none" stroke={`url(#${gid})`} strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round">
        {PATHS.map((d, i) => (
          <m.path
            key={i}
            d={d}
            initial={{ pathLength: reduce ? 1 : 0, opacity: reduce ? 1 : 0 }}
            animate={{ pathLength: 1, opacity: 1 }}
            transition={{ duration: 1.6, delay: reduce ? 0 : delay + i * 0.12, ease }}
          />
        ))}
        {/* ruedas */}
        {[74, 166].map((cx, i) => (
          <m.circle
            key={cx}
            cx={cx}
            cy="305"
            r="6.5"
            initial={{ pathLength: reduce ? 1 : 0, opacity: reduce ? 1 : 0 }}
            animate={{ pathLength: 1, opacity: 1 }}
            transition={{ duration: 0.8, delay: reduce ? 0 : delay + 1 + i * 0.1, ease }}
          />
        ))}
      </g>

      {/* pantalla del cabezal */}
      <rect
        x="178"
        y="46"
        width="30"
        height="15"
        rx="3"
        fill="color-mix(in oklab, var(--brand) 22%, transparent)"
        stroke="var(--brand)"
        strokeWidth={stroke * 0.85}
        className="loop loop-blink"
      />
      {/* marca */}
      <m.text
        x="40"
        y="54"
        fontSize="9"
        letterSpacing="0.5"
        fill="var(--muted)"
        initial={{ opacity: reduce ? 1 : 0 }}
        animate={{ opacity: 0.8 }}
        transition={{ duration: 0.6, delay: reduce ? 0 : delay + 1.3 }}
      >
        biow
      </m.text>
    </svg>
  );
}
