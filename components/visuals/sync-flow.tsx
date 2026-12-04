"use client";

import { useReducedMotion } from "motion/react";
import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import { DashboardIcon, WatchIcon } from "./device-icons";

const PATH = "M110 110 C 220 30, 300 190, 400 110 S 580 30, 690 110";

/** Partículas que viajan desde el wearable hasta el dashboard (cómo funciona). */
export function SyncFlow({ className }: { className?: string }) {
  const reduce = useReducedMotion();
  const ref = useRef<SVGSVGElement>(null);
  // SMIL: pausar las partículas fuera de pantalla
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([e]) => (e.isIntersecting ? el.unpauseAnimations() : el.pauseAnimations()));
    io.observe(el);
    return () => io.disconnect();
  }, []);
  const particles = Array.from({ length: 7 }, (_, i) => i);

  return (
    <svg ref={ref} viewBox="0 0 800 220" className={cn("h-auto w-full", className)} role="img" aria-label="Los datos viajan desde tu wearable a tu panel">
      <defs>
        <linearGradient id="sf-line" x1="0" x2="1">
          <stop offset="0%" stopColor="var(--brand)" stopOpacity="0.15" />
          <stop offset="50%" stopColor="var(--brand)" stopOpacity="0.6" />
          <stop offset="100%" stopColor="var(--brand-2)" stopOpacity="0.15" />
        </linearGradient>
      </defs>

      <path id="sf-path" d={PATH} fill="none" stroke="url(#sf-line)" strokeWidth="1.25" strokeDasharray="3 5" />

      {!reduce &&
        particles.map((i) => (
          <circle key={i} r={i % 3 === 0 ? 3.5 : 2.2} fill={i % 2 ? "var(--brand-2)" : "var(--brand)"}>
            <animateMotion dur="3.6s" begin={`${i * 0.5}s`} repeatCount="indefinite" keyPoints="0;1" keyTimes="0;1" calcMode="spline" keySplines="0.4 0 0.2 1">
              <mpath href="#sf-path" />
            </animateMotion>
            <animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.1;0.85;1" dur="3.6s" begin={`${i * 0.5}s`} repeatCount="indefinite" />
          </circle>
        ))}

      <g>
        <circle cx="70" cy="110" r="44" fill="var(--surface-2)" stroke="var(--border)" />
        <g color="var(--text)">
          <WatchIcon x={46} y={86} size={48} />
        </g>
      </g>

      <g>
        <circle cx="400" cy="110" r="22" fill="var(--surface)" stroke="var(--brand)" strokeOpacity="0.6" />
        <text x="400" y="114.5" textAnchor="middle" fontSize="10.5" fill="var(--muted)" fontFamily="var(--font-geist-mono)">
          sync
        </text>
      </g>

      <g>
        <rect x="690" y="62" width="96" height="96" rx="20" fill="var(--surface-2)" stroke="var(--border)" />
        <g color="var(--text)">
          <DashboardIcon x={714} y={86} size={48} />
        </g>
      </g>
    </svg>
  );
}
