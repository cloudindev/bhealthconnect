"use client";

import { useRef } from "react";
import { cn } from "@/lib/utils";

/** Tarjeta con brillo que sigue al cursor (solo punteros finos / desktop). */
export function CursorGlow({ className, children }: { className?: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  return (
    <div
      ref={ref}
      onPointerMove={(e) => {
        if (e.pointerType !== "mouse" || !ref.current) return;
        const r = ref.current.getBoundingClientRect();
        ref.current.style.setProperty("--gx", `${e.clientX - r.left}px`);
        ref.current.style.setProperty("--gy", `${e.clientY - r.top}px`);
      }}
      className={cn(
        "group/glow relative overflow-hidden rounded-2xl border bg-card",
        "before:pointer-events-none before:absolute before:inset-0 before:opacity-0 before:transition-opacity before:duration-300",
        "before:bg-[radial-gradient(420px_circle_at_var(--gx,50%)_var(--gy,50%),color-mix(in_oklab,var(--brand)_12%,transparent),transparent_60%)]",
        "[@media(pointer:fine)]:hover:before:opacity-100",
        className,
      )}
    >
      {children}
    </div>
  );
}
