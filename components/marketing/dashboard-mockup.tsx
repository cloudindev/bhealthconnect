"use client";

import { m, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

const HRV = [48, 52, 50, 55, 53, 58, 61, 57, 60, 64, 62, 66];

function spark(values: number[], w: number, h: number) {
  const min = Math.min(...values);
  const max = Math.max(...values);
  return values
    .map((v, i) => `${i === 0 ? "M" : "L"}${((i / (values.length - 1)) * w).toFixed(1)} ${(h - ((v - min) / (max - min)) * h).toFixed(1)}`)
    .join(" ");
}

/** Mockup ligero del dashboard (HTML + SVG, sin librerías de gráficas). */
export function DashboardMockup({ className }: { className?: string }) {
  const reduce = useReducedMotion();
  return (
    <div className={cn("w-[300px] rounded-2xl border bg-surface/90 p-4 shadow-glow backdrop-blur-md", className)} aria-hidden>
      <div className="mb-3 flex items-center justify-between">
        <span className="text-xs text-muted-foreground">Recuperación</span>
        <span className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
          <span className="size-1.5 animate-pulse-dot rounded-full bg-brand" /> Oura · Garmin
        </span>
      </div>
      <div className="flex items-end gap-3">
        <span className="font-mono text-5xl font-medium tabular">78</span>
        <span className="mb-2 rounded-full bg-brand/10 px-2 py-0.5 font-mono text-xs text-brand">+6</span>
      </div>
      <div className="mt-4 grid grid-cols-3 gap-2">
        {[
          { k: "HRV", v: "64", u: "ms" },
          { k: "FC reposo", v: "51", u: "lpm" },
          { k: "Sueño", v: "7:42", u: "h" },
        ].map((m) => (
          <div key={m.k} className="rounded-xl bg-surface-2 p-2">
            <p className="text-[10px] text-muted-foreground">{m.k}</p>
            <p className="font-mono text-sm tabular">
              {m.v}
              <span className="ml-0.5 text-[10px] text-muted-foreground">{m.u}</span>
            </p>
          </div>
        ))}
      </div>
      <svg viewBox="0 0 268 60" className="mt-4 h-14 w-full">
        <defs>
          <linearGradient id="dm-fill" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="var(--brand)" stopOpacity="0.25" />
            <stop offset="100%" stopColor="var(--brand)" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={`${spark(HRV, 268, 52)} L268 60 L0 60 Z`} fill="url(#dm-fill)" transform="translate(0 4)" />
        <m.path
          d={spark(HRV, 268, 52)}
          transform="translate(0 4)"
          fill="none"
          stroke="var(--brand)"
          strokeWidth="2"
          strokeLinecap="round"
          initial={{ pathLength: reduce ? 1 : 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 1.8, delay: 0.6, ease: [0.22, 1, 0.36, 1] }}
        />
      </svg>
    </div>
  );
}
