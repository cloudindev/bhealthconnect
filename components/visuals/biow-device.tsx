"use client";

import { usePlayWhenVisible } from "./use-play";

/**
 * Ilustración vectorial genérica y minimalista del regenerador biow (líneas finas).
 * `active` añade un halo pulsante (p. ej. al vincularse).
 */
export function BiowDevice({ className, active = false }: { className?: string; active?: boolean }) {
  const [ref, play] = usePlayWhenVisible<HTMLDivElement>();
  return (
    <div ref={ref} data-play={play} className={className}>
    <svg viewBox="0 0 240 280" className="h-auto w-full" role="img" aria-label="Dispositivo biow">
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
        <circle cx="120" cy="118" r="110" fill="url(#bd-halo)" className="loop loop-glow" />
      )}

      {/* cuerpo */}
      <rect x="58" y="36" width="124" height="200" rx="28" fill="url(#bd-body)" stroke="var(--border)" strokeWidth="1.25" />
      <rect x="66" y="44" width="108" height="184" rx="22" fill="none" stroke="var(--text)" strokeOpacity="0.06" />

      {/* emisor circular */}
      <circle cx="120" cy="118" r="42" fill="none" stroke="var(--text)" strokeOpacity="0.18" />
      <circle cx="120" cy="118" r="30" fill="none" stroke="var(--text)" strokeOpacity="0.12" />
      {[0, 1, 2].map((i) => (
        <circle
          key={i}
          cx="120"
          cy="118"
          r="18"
          fill="none"
          stroke="var(--brand)"
          strokeWidth="1"
          strokeOpacity={active ? 1 : 0.35}
          className={active ? "loop loop-ping" : undefined}
          style={active ? { animationDelay: `${i * 0.8}s` } : undefined}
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
    </div>
  );
}
