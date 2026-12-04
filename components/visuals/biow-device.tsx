"use client";

import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

/**
 * Ilustración vectorial genérica y minimalista del regenerador biow (líneas finas).
 * `active` añade un halo pulsante (p. ej. al vincularse).
 */
export function BiowDevice({ className, active = false }: { className?: string; active?: boolean }) {
  const reduce = useReducedMotion();
  return (
    <svg viewBox="0 0 240 280" className={cn("h-auto w-full", className)} role="img" aria-label="Dispositivo biow">
      <defs>
        <radialGradient id="bd-halo" cx="50%" cy="42%" r="50%">
          <stop offset="0%" stopColor="var(--brand)" stopOpacity="0.4" />
          <stop offset="100%" stopColor="var(--brand)" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="bd-body" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1a2026" />
          <stop offset="100%" stopColor="#0e1114" />
        </linearGradient>
      </defs>

      {active && (
        <motion.circle
          cx="120"
          cy="118"
          r="110"
          fill="url(#bd-halo)"
          style={{ transformOrigin: "120px 118px", transformBox: "view-box" }}
          initial={{ opacity: 0, scale: 0.8 }}
          animate={reduce ? { opacity: 1 } : { opacity: [0.5, 1, 0.5], scale: [0.95, 1.05, 0.95] }}
          transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
        />
      )}

      {/* cuerpo */}
      <rect x="58" y="36" width="124" height="200" rx="28" fill="url(#bd-body)" stroke="var(--border)" strokeWidth="1.25" />
      <rect x="66" y="44" width="108" height="184" rx="22" fill="none" stroke="var(--text)" strokeOpacity="0.06" />

      {/* emisor circular */}
      <circle cx="120" cy="118" r="42" fill="none" stroke="var(--text)" strokeOpacity="0.18" />
      <circle cx="120" cy="118" r="30" fill="none" stroke="var(--text)" strokeOpacity="0.12" />
      {[0, 1, 2].map((i) => (
        <motion.circle
          key={i}
          cx="120"
          cy="118"
          r="18"
          fill="none"
          stroke="var(--brand)"
          strokeWidth="1"
          style={{ transformOrigin: "120px 118px", transformBox: "view-box" }}
          initial={{ opacity: active ? 0.8 : 0.35 }}
          animate={reduce || !active ? undefined : { scale: [1, 2.3], opacity: [0.8, 0] }}
          transition={{ duration: 2.4, delay: i * 0.8, repeat: Infinity, ease: "easeOut" }}
        />
      ))}
      <circle cx="120" cy="118" r="7" fill={active ? "var(--brand)" : "var(--muted)"} />

      {/* panel inferior */}
      <path d="M92 186h56" stroke="var(--text)" strokeOpacity="0.25" strokeLinecap="round" />
      <path d="M100 198h40" stroke="var(--text)" strokeOpacity="0.12" strokeLinecap="round" />
      <circle cx="160" cy="212" r="3" fill={active ? "var(--brand)" : "var(--border)"} />
      <text x="80" y="216" fontSize="10" fill="var(--muted)" fontFamily="var(--font-geist-mono)" letterSpacing="1">
        biow
      </text>

      {/* base */}
      <ellipse cx="120" cy="252" rx="78" ry="8" fill="#000" opacity="0.45" />
    </svg>
  );
}
