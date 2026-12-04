"use client";

import { animate, m, useInView, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { CursorGlow, HeartLine, SleepArc, StepRings } from "@/components/visuals";

type Item = { t: string; d: string };

function CountUp({ to }: { to: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const reduce = useReducedMotion();
  const [v, setV] = useState(reduce ? to : 0);
  useEffect(() => {
    if (!inView || reduce) return;
    const c = animate(0, to, { duration: 1.6, ease: [0.22, 1, 0.36, 1], onUpdate: (x) => setV(Math.round(x)) });
    return () => c.stop();
  }, [inView, reduce, to]);
  return <span ref={ref}>{v}</span>;
}

const STAGES = [
  { h: [22, 58, 20], c: ["var(--brand-2)", "color-mix(in oklab, var(--brand-2) 55%, transparent)", "var(--warn)"] },
];

function SleepStages() {
  const nights = [0.9, 0.75, 0.95, 0.82, 0.88, 0.7, 0.93];
  return (
    <div className="flex h-28 items-end gap-2" aria-hidden>
      {nights.map((n, i) => (
        <m.div
          key={i}
          className="flex flex-1 flex-col overflow-hidden rounded-md"
          initial={{ height: 0 }}
          whileInView={{ height: `${n * 100}%` }}
          viewport={{ once: true }}
          transition={{ duration: 0.9, delay: i * 0.06, ease: [0.22, 1, 0.36, 1] }}
        >
          {STAGES[0].h.map((h, j) => (
            <div key={j} style={{ height: `${h}%`, background: STAGES[0].c[j] }} />
          ))}
        </m.div>
      ))}
    </div>
  );
}

export function Bento({ items }: { items: { sleep: Item; hrv: Item; activity: Item; recovery: Item } }) {
  return (
    <div className="grid gap-4 md:grid-cols-6">
      <CursorGlow className="p-7 md:col-span-4">
        <div className="flex items-start justify-between gap-6">
          <div>
            <h3 className="text-xl font-medium">{items.sleep.t}</h3>
            <p className="mt-1 max-w-sm text-muted-foreground">{items.sleep.d}</p>
          </div>
          <SleepArc className="w-28 shrink-0" value={0.86} />
        </div>
        <div className="mt-8">
          <SleepStages />
          <div className="mt-3 flex gap-4 text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5"><i className="size-2 rounded-full bg-brand-2" />Profundo</span>
            <span className="flex items-center gap-1.5"><i className="size-2 rounded-full bg-brand-2/55" />Ligero</span>
            <span className="flex items-center gap-1.5"><i className="size-2 rounded-full bg-warn" />REM</span>
          </div>
        </div>
      </CursorGlow>

      <CursorGlow className="flex flex-col justify-between p-7 md:col-span-2">
        <div>
          <h3 className="text-xl font-medium">{items.recovery.t}</h3>
          <p className="mt-1 text-muted-foreground">{items.recovery.d}</p>
        </div>
        <p className="mt-8 font-mono text-7xl font-medium tabular text-brand">
          <CountUp to={78} />
        </p>
      </CursorGlow>

      <CursorGlow className="p-7 md:col-span-3">
        <h3 className="text-xl font-medium">{items.hrv.t}</h3>
        <p className="mt-1 text-muted-foreground">{items.hrv.d}</p>
        <HeartLine className="mt-6 max-w-sm" />
        <div className="mt-2 flex gap-6 font-mono text-sm">
          <span>
            64 <span className="text-muted-foreground">ms HRV</span>
          </span>
          <span>
            51 <span className="text-muted-foreground">lpm</span>
          </span>
        </div>
      </CursorGlow>

      <CursorGlow className="flex items-center gap-6 p-7 md:col-span-3">
        <div className="flex-1">
          <h3 className="text-xl font-medium">{items.activity.t}</h3>
          <p className="mt-1 text-muted-foreground">{items.activity.d}</p>
          <p className="mt-6 font-mono text-3xl tabular">
            9.412 <span className="text-base text-muted-foreground">pasos</span>
          </p>
        </div>
        <StepRings className="w-32 shrink-0" />
      </CursorGlow>
    </div>
  );
}
