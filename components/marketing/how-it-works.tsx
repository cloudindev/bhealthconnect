"use client";

import { m } from "motion/react";
import { staggerChild, staggerParent, SyncFlow } from "@/components/visuals";

type Step = { t: string; d: string };

export function HowItWorksSteps({ steps }: { steps: Step[] }) {
  return (
    <>
      <div className="my-14">
        <SyncFlow className="mx-auto max-w-4xl" />
      </div>
      <m.ol
        variants={staggerParent}
        initial="hidden"
        whileInView="show"
        viewport={{ once: true, margin: "-80px" }}
        className="grid gap-4 md:grid-cols-3"
      >
        {steps.map((s, i) => (
          <m.li key={s.t} variants={staggerChild} className="rounded-3xl border bg-card p-7">
            <span className="font-mono text-sm text-brand">0{i + 1}</span>
            <h3 className="mt-6 text-xl font-medium">{s.t}</h3>
            <p className="mt-2 text-muted-foreground">{s.d}</p>
          </m.li>
        ))}
      </m.ol>
    </>
  );
}
