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

const ease = [0.22, 1, 0.36, 1] as const;

/** Fases por noche (% del total), de abajo arriba: profundo, ligero, REM, despierto. */
const STAGE_KEYS = [
  { k: "Profundo", c: "var(--m-deep)" },
  { k: "Ligero", c: "var(--m-light)" },
  { k: "REM", c: "var(--m-rem)" },
  { k: "Despierto", c: "var(--m-awake)" },
];
const NIGHTS = [
  { h: 0.9, s: [22, 50, 22, 6] },
  { h: 0.75, s: [18, 54, 20, 8] },
  { h: 0.95, s: [24, 48, 24, 4] },
  { h: 0.82, s: [20, 52, 22, 6] },
  { h: 0.88, s: [23, 49, 23, 5] },
  { h: 0.7, s: [15, 56, 19, 10] },
  { h: 0.93, s: [25, 47, 24, 4] },
];

function SleepStages() {
  return (
    <div className="flex h-28 items-end gap-2" aria-hidden>
      {NIGHTS.map((n, i) => (
        <m.div
          key={i}
          className="flex flex-1 flex-col-reverse overflow-hidden rounded-md"
          initial={{ height: 0 }}
          whileInView={{ height: `${n.h * 100}%` }}
          viewport={{ once: true }}
          transition={{ duration: 0.9, delay: i * 0.06, ease }}
        >
          {n.s.map((h, j) => (
            <div key={j} className="border-t border-black/30 first:border-t-0" style={{ height: `${h}%`, background: STAGE_KEYS[j].c }} />
          ))}
        </m.div>
      ))}
    </div>
  );
}

/** Barra de zonas de recuperación (baja → óptima) con marcador. */
function RecoveryZones({ value }: { value: number }) {
  const reduce = useReducedMotion();
  return (
    <div className="mt-6" aria-hidden>
      <div className="relative h-2 rounded-full bg-[linear-gradient(90deg,var(--m-heart),var(--m-awake)_45%,var(--m-recovery)_80%,var(--brand-2))]">
        <m.span
          className="absolute top-1/2 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-background bg-foreground shadow-[0_0_0_4px_color-mix(in_oklab,var(--m-recovery)_35%,transparent)]"
          initial={{ left: reduce ? `${value}%` : "0%" }}
          whileInView={{ left: `${value}%` }}
          viewport={{ once: true }}
          transition={{ duration: 1.6, ease }}
        />
      </div>
      <div className="mt-2 flex justify-between text-[10px] uppercase tracking-wider text-muted-foreground">
        <span>Baja</span>
        <span>Media</span>
        <span className="text-m-recovery">Óptima</span>
      </div>
    </div>
  );
}

const HRV_DAYS = [48, 52, 50, 55, 53, 58, 61, 57, 60, 64, 62, 66, 63, 64];

function HrvBars() {
  const min = 40;
  const max = Math.max(...HRV_DAYS);
  return (
    <div className="mt-6 flex h-20 items-end gap-1" aria-hidden>
      {HRV_DAYS.map((v, i) => (
        <m.div
          key={i}
          className="flex-1 rounded-t-[4px]"
          style={{
            background: `linear-gradient(180deg, var(--m-hrv), color-mix(in oklab, var(--m-sleep) ${60 - i * 3}%, transparent))`,
            opacity: 0.45 + (i / HRV_DAYS.length) * 0.55,
          }}
          initial={{ height: 0 }}
          whileInView={{ height: `${((v - min) / (max - min)) * 100}%` }}
          viewport={{ once: true }}
          transition={{ duration: 0.8, delay: i * 0.04, ease }}
        />
      ))}
    </div>
  );
}

const HOURLY = [0, 0, 0, 0, 0, 0, 2, 9, 6, 3, 4, 5, 8, 4, 3, 4, 5, 10, 7, 4, 3, 1, 0, 0];

function ActivityHours() {
  const max = Math.max(...HOURLY);
  return (
    <div className="mt-5 flex h-12 items-end gap-[3px]" aria-hidden>
      {HOURLY.map((v, i) => (
        <m.div
          key={i}
          className="flex-1 rounded-sm"
          style={{
            background: v / max > 0.6 ? "var(--m-activity)" : v / max > 0.3 ? "var(--m-energy)" : "color-mix(in oklab, var(--m-activity) 25%, transparent)",
          }}
          initial={{ height: 2 }}
          whileInView={{ height: `${Math.max((v / max) * 100, 6)}%` }}
          viewport={{ once: true }}
          transition={{ duration: 0.7, delay: i * 0.025, ease }}
        />
      ))}
    </div>
  );
}

export function Bento({ items }: { items: { sleep: Item; hrv: Item; activity: Item; recovery: Item } }) {
  return (
    <div className="grid gap-4 md:grid-cols-6">
      <CursorGlow tint="var(--m-sleep)" className="p-7 md:col-span-4">
        <div className="flex items-start justify-between gap-6">
          <div>
            <h3 className="text-xl font-medium">{items.sleep.t}</h3>
            <p className="mt-1 max-w-sm text-muted-foreground">{items.sleep.d}</p>
          </div>
          <SleepArc className="w-28 shrink-0" value={0.86} />
        </div>
        <div className="mt-8">
          <SleepStages />
          <div className="mt-3 flex flex-wrap gap-4 text-xs text-muted-foreground">
            {STAGE_KEYS.map((s) => (
              <span key={s.k} className="flex items-center gap-1.5">
                <i className="size-2 rounded-full" style={{ background: s.c }} />
                {s.k}
              </span>
            ))}
          </div>
        </div>
      </CursorGlow>

      <CursorGlow tint="var(--m-recovery)" className="flex flex-col justify-between p-7 md:col-span-2">
        <div>
          <h3 className="text-xl font-medium">{items.recovery.t}</h3>
          <p className="mt-1 text-muted-foreground">{items.recovery.d}</p>
        </div>
        <div>
          <p className="mt-8 bg-[linear-gradient(120deg,var(--m-recovery),var(--brand-2))] bg-clip-text font-mono text-7xl font-medium text-transparent tabular">
            <CountUp to={78} />
          </p>
          <RecoveryZones value={78} />
        </div>
      </CursorGlow>

      <CursorGlow tint="var(--m-hrv)" className="p-7 md:col-span-3">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3 className="text-xl font-medium">{items.hrv.t}</h3>
            <p className="mt-1 text-muted-foreground">{items.hrv.d}</p>
          </div>
          <HeartLine className="w-28 shrink-0" />
        </div>
        <HrvBars />
        <div className="mt-3 flex gap-6 font-mono text-sm">
          <span className="text-m-hrv">
            64 <span className="text-muted-foreground">ms HRV</span>
          </span>
          <span className="text-m-heart">
            51 <span className="text-muted-foreground">lpm</span>
          </span>
        </div>
      </CursorGlow>

      <CursorGlow tint="var(--m-activity)" className="flex items-center gap-6 p-7 md:col-span-3">
        <div className="min-w-0 flex-1">
          <h3 className="text-xl font-medium">{items.activity.t}</h3>
          <p className="mt-1 text-muted-foreground">{items.activity.d}</p>
          <p className="mt-6 font-mono text-3xl tabular text-m-activity">
            9.412 <span className="text-base text-muted-foreground">pasos</span>
          </p>
          <ActivityHours />
        </div>
        <StepRings className="w-32 shrink-0" />
      </CursorGlow>
    </div>
  );
}
