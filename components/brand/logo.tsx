import Link from "next/link";
import { useId } from "react";
import { cn } from "@/lib/utils";
import { MARK_RINGS, MARK_STROKE, arcPath } from "./mark";

/** Marca de biow: tres anillos de progreso concéntricos (ver ./mark.ts). */
export function LogoMark({ className }: { className?: string }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg viewBox="0 0 24 24" className={cn("size-6", className)} aria-hidden>
      <defs>
        {MARK_RINGS.map((ring, i) => (
          <linearGradient key={i} id={`lm-${id}-${i}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={ring.color} />
            <stop offset="100%" stopColor={ring.color2} />
          </linearGradient>
        ))}
      </defs>
      {MARK_RINGS.map((ring, i) => (
        <g key={i} fill="none" strokeWidth={MARK_STROKE} strokeLinecap="round">
          <circle cx="12" cy="12" r={ring.r} stroke={ring.color} strokeOpacity="0.16" />
          <path d={arcPath(12, 12, ring.r, ring.frac)} stroke={`url(#lm-${id}-${i})`} />
        </g>
      ))}
    </svg>
  );
}

/** Logotipo textual de biow + marca de anillos. Sustituible por el SVG oficial de la marca. */
export function Logo({ className, href = "/", suffix = true }: { className?: string; href?: string | null; suffix?: boolean }) {
  const content = (
    <span className={cn("inline-flex items-center gap-2 font-semibold tracking-tight", className)}>
      <LogoMark />
      <span className="text-[1.15rem] leading-none">biow</span>
      {suffix && <span className="text-xs font-normal text-muted-foreground">Health Connect</span>}
    </span>
  );
  if (href === null) return content;
  return (
    <Link href={href} aria-label="biow Health Connect — inicio" className="rounded-md">
      {content}
    </Link>
  );
}
