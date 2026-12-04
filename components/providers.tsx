"use client";

import { domAnimation, LazyMotion, MotionConfig } from "motion/react";

/** Proveedores globales mínimos (la web pública debe pesar poco). */
export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </LazyMotion>
  );
}
