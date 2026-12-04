"use client";

import { AnimatePresence, m } from "motion/react";

export function StepTransition({ step, children }: { step: number; children: React.ReactNode }) {
  return (
    <AnimatePresence mode="wait" initial={false}>
      <m.div key={step} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}>
        {children}
      </m.div>
    </AnimatePresence>
  );
}
