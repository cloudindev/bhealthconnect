"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, m, useReducedMotion } from "motion/react";
import { usePlayWhenVisible } from "@/components/visuals/use-play";
import { cn } from "@/lib/utils";

/**
 * Smartwatch (estilo Apple Watch) dibujado en HTML/CSS, con pantallas simuladas
 * de la app que rotan solas: recuperación, sueño y HRV. Sin imágenes ni
 * librerías de gráficas. Se pausa fuera de pantalla y con reduced-motion.
 */

const ease = [0.22, 1, 0.36, 1] as const;
const INTERVAL = 4200;
const SCREENS = [RecoveryScreen, SleepScreen, HrvScreen, ActivityScreen];

export function WatchMockup({ className }: { className?: string }) {
  const reduce = useReducedMotion();
  const [ref, visible] = usePlayWhenVisible<HTMLDivElement>();
  const [screen, setScreen] = useState(0);
  const Screen = SCREENS[screen];

  useEffect(() => {
    if (reduce || !visible) return;
    const t = setInterval(() => setScreen((s) => (s + 1) % SCREENS.length), INTERVAL);
    return () => clearInterval(t);
  }, [reduce, visible]);

  return (
    <div ref={ref} className={cn("relative w-[248px] select-none sm:w-[268px]", className)} aria-hidden>
      {/* correa superior */}
      <Band className="mask-[linear-gradient(to_top,#000_55%,transparent)] rounded-t-[1.6rem]" />

      {/* caja */}
      <div className="relative z-10 rounded-[3.4rem] bg-[linear-gradient(150deg,#3a4148_0%,#14181c_38%,#0b0d10_70%,#2a3036_100%)] p-[3px] shadow-[0_40px_80px_-30px_rgba(0,0,0,0.9),0_0_0_1px_rgba(255,255,255,0.06)]">
        <div className="rounded-[3.25rem] bg-[#050607] p-[11px] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.05)]">
          <div className="relative aspect-[0.83] overflow-hidden rounded-[2.6rem] bg-black">
            {/* reflejo del cristal */}
            <div className="pointer-events-none absolute inset-0 z-20 bg-[linear-gradient(125deg,rgba(255,255,255,0.07)_0%,transparent_32%)]" />

            <div className="relative flex h-full flex-col px-5 pb-4 pt-4">
              <div className="flex items-center justify-between text-[11px] font-medium">
                <span className="text-brand">biow</span>
                <span className="tabular text-foreground/90">10:09</span>
              </div>

              <div className="relative mt-1 flex-1">
                <AnimatePresence mode="wait" initial={false}>
                  <m.div
                    key={screen}
                    initial={{ opacity: 0, y: 14, filter: "blur(4px)" }}
                    animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                    exit={{ opacity: 0, y: -14, filter: "blur(4px)" }}
                    transition={{ duration: 0.45, ease }}
                    className="absolute inset-0"
                  >
                    <Screen reduce={!!reduce} />
                  </m.div>
                </AnimatePresence>
              </div>

              {/* indicador de página */}
              <div className="mt-2 flex justify-center gap-1">
                {SCREENS.map((_, i) => (
                  <span
                    key={i}
                    className={cn("h-1 rounded-full transition-all duration-500", i === screen ? "w-3 bg-foreground/90" : "w-1 bg-foreground/30")}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* corona digital y botón lateral */}
        <div className="absolute -right-[7px] top-[24%] h-12 w-[10px] rounded-r-md bg-[repeating-linear-gradient(180deg,#4a525a_0_2px,#22272c_2px_4px)] shadow-[inset_-1px_0_0_rgba(255,255,255,0.15)]">
          <span className="absolute inset-y-2 right-0 w-[2px] rounded-full bg-brand/80" />
        </div>
        <div className="absolute -right-[4px] top-[48%] h-16 w-[6px] rounded-r-sm bg-[linear-gradient(90deg,#1c2126,#3a4148)]" />
      </div>

      {/* correa inferior */}
      <Band className="mask-[linear-gradient(to_bottom,#000_55%,transparent)] rounded-b-[1.6rem]" />
    </div>
  );
}

function Band({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "mx-auto -my-3 h-24 w-[64%] bg-[linear-gradient(90deg,#0f1215,#1d2328_30%,#232a30_50%,#1d2328_70%,#0f1215)] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.04)]",
        className,
      )}
    />
  );
}

/* ---------------------------------------------------------------- pantallas */

type ScreenProps = { reduce: boolean };

function Title({ children, value, color }: { children: React.ReactNode; value?: React.ReactNode; color: string }) {
  return (
    <div className="flex items-baseline justify-between">
      <p className="text-[13px] font-semibold" style={{ color }}>
        {children}
      </p>
      {value}
    </div>
  );
}

function RecoveryScreen({ reduce }: ScreenProps) {
  const r = 46;
  const c = 2 * Math.PI * r;
  const pct = 0.78;
  return (
    <div className="flex h-full flex-col">
      <Title color="var(--m-recovery)" value={<span className="rounded-full bg-m-recovery/15 px-1.5 py-0.5 font-mono text-[10px] text-m-recovery">+6</span>}>Recuperación</Title>
      <div className="relative mx-auto mt-1 size-[122px]">
        <svg viewBox="0 0 120 120" className="size-full -rotate-90 drop-shadow-[0_0_10px_color-mix(in_oklab,var(--m-recovery)_45%,transparent)]">
          <defs>
            <linearGradient id="wm-ring" x1="0" x2="1" y1="0" y2="1">
              <stop offset="0%" stopColor="var(--brand-2)" />
              <stop offset="55%" stopColor="var(--m-recovery)" />
              <stop offset="100%" stopColor="#a6f4c5" />
            </linearGradient>
          </defs>
          <circle cx="60" cy="60" r={r} fill="none" stroke="color-mix(in oklab, var(--m-recovery) 16%, transparent)" strokeWidth="11" />
          <m.circle
            cx="60"
            cy="60"
            r={r}
            fill="none"
            stroke="url(#wm-ring)"
            strokeWidth="11"
            strokeLinecap="round"
            strokeDasharray={c}
            initial={{ strokeDashoffset: reduce ? c * (1 - pct) : c }}
            animate={{ strokeDashoffset: c * (1 - pct) }}
            transition={{ duration: 1.3, ease, delay: 0.15 }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-mono text-[34px] font-medium leading-none tabular">78</span>
          <span className="mt-1 text-[9px] uppercase tracking-wider text-muted-foreground">Óptima</span>
        </div>
      </div>
      <div className="mt-auto grid grid-cols-2 gap-1.5">
        {[
          { k: "HRV", v: "64", u: "ms", c: "text-m-hrv" },
          { k: "FC reposo", v: "51", u: "lpm", c: "text-m-heart" },
        ].map((x) => (
          <div key={x.k} className="rounded-xl bg-white/[0.06] px-2 py-1.5">
            <p className="text-[9px] text-muted-foreground">{x.k}</p>
            <p className={cn("font-mono text-[15px] leading-tight tabular", x.c)}>
              {x.v}
              <span className="ml-0.5 text-[9px] text-muted-foreground">{x.u}</span>
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Hipnograma: [fase, duración relativa]. 0=despierto, 1=REM, 2=ligero, 3=profundo */
const HYPNO: [number, number][] = [
  [0, 2], [2, 4], [3, 6], [2, 3], [1, 3], [2, 4], [3, 4], [2, 3], [1, 5], [2, 4], [0, 1], [2, 3], [1, 6], [2, 2], [0, 2],
];
const STAGE_COLOR = ["var(--m-awake)", "var(--m-rem)", "var(--m-light)", "var(--m-deep)"];

function SleepScreen({ reduce }: ScreenProps) {
  const total = HYPNO.reduce((a, [, d]) => a + d, 0);
  let x = 0;
  return (
    <div className="flex h-full flex-col">
      <Title color="var(--m-sleep)" value={<span className="text-[10px] text-muted-foreground">anoche</span>}>Sueño</Title>
      <p className="mt-1 font-mono text-[30px] font-medium leading-none tabular">
        7<span className="text-[15px] text-muted-foreground">h</span> 42<span className="text-[15px] text-muted-foreground">m</span>
      </p>
      <svg viewBox="0 0 200 84" className="mt-3 w-full" preserveAspectRatio="none">
        {[0, 1, 2, 3].map((row) => (
          <line key={row} x1="0" x2="200" y1={10 + row * 21} y2={10 + row * 21} stroke="rgba(255,255,255,0.06)" strokeDasharray="2 3" />
        ))}
        {HYPNO.map(([stage, d], i) => {
          const w = (d / total) * 200;
          const rect = (
            <m.rect
              key={i}
              x={x + 0.6}
              y={3 + stage * 21}
              width={Math.max(w - 1.2, 1)}
              height="14"
              rx="4"
              fill={STAGE_COLOR[stage]}
              initial={{ opacity: reduce ? 1 : 0, scaleY: reduce ? 1 : 0.3 }}
              animate={{ opacity: 1, scaleY: 1 }}
              transition={{ duration: 0.4, delay: reduce ? 0 : 0.1 + i * 0.04, ease }}
              style={{ transformBox: "fill-box", transformOrigin: "center" }}
            />
          );
          x += w;
          return rect;
        })}
      </svg>
      <div className="mt-auto grid grid-cols-2 gap-x-2 gap-y-1 text-[9px]">
        {[
          { k: "Profundo", v: "1h 38m", c: 3 },
          { k: "REM", v: "1h 52m", c: 1 },
          { k: "Ligero", v: "3h 51m", c: 2 },
          { k: "Despierto", v: "21m", c: 0 },
        ].map((s) => (
          <div key={s.k} className="flex items-center gap-1.5">
            <span className="size-1.5 rounded-full" style={{ background: STAGE_COLOR[s.c] }} />
            <span className="text-muted-foreground">{s.k}</span>
            <span className="ml-auto font-mono tabular text-foreground/90">{s.v}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

const HRV_WEEK = [52, 55, 49, 58, 57, 61, 64];
const DAYS = ["L", "M", "X", "J", "V", "S", "D"];

function HrvScreen({ reduce }: ScreenProps) {
  const max = Math.max(...HRV_WEEK);
  const min = 40;
  return (
    <div className="flex h-full flex-col">
      <Title color="var(--m-hrv)" value={<span className="text-[10px] text-muted-foreground">7 días</span>}>HRV</Title>
      <div className="mt-1 flex items-end gap-2">
        <p className="font-mono text-[30px] font-medium leading-none tabular">
          64<span className="ml-0.5 text-[13px] text-muted-foreground">ms</span>
        </p>
        <span className="mb-0.5 rounded-full bg-m-hrv/15 px-1.5 py-0.5 font-mono text-[10px] text-m-hrv">▲ 11%</span>
      </div>
      <div className="mt-auto flex h-[92px] items-end justify-between gap-1.5">
        {HRV_WEEK.map((v, i) => {
          const h = ((v - min) / (max - min)) * 100;
          const last = i === HRV_WEEK.length - 1;
          return (
            <div key={i} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
              <m.div
                className={cn(
                  "w-full rounded-md bg-[linear-gradient(180deg,var(--m-hrv),var(--m-sleep))]",
                  last && "shadow-[0_0_14px_color-mix(in_oklab,var(--m-hrv)_60%,transparent)]",
                )}
                style={{ opacity: last ? 1 : 0.35 + i * 0.08 }}
                initial={{ height: reduce ? `${h}%` : "6%" }}
                animate={{ height: `${h}%` }}
                transition={{ duration: 0.7, delay: reduce ? 0 : 0.08 + i * 0.06, ease }}
              />
              <span className={cn("text-[8px]", last ? "text-foreground" : "text-muted-foreground")}>{DAYS[i]}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

const STEPS_HOURLY = [0, 1, 6, 9, 4, 3, 5, 8, 4, 3, 7, 10, 6, 2];

function ActivityScreen({ reduce }: ScreenProps) {
  const max = Math.max(...STEPS_HOURLY);
  return (
    <div className="flex h-full flex-col">
      <Title color="var(--m-activity)" value={<span className="text-[10px] text-muted-foreground">hoy</span>}>
        Actividad
      </Title>
      <p className="mt-1 font-mono text-[30px] font-medium leading-none tabular">
        7.912<span className="ml-1 text-[12px] text-muted-foreground">pasos</span>
      </p>
      <div className="mt-3 flex h-[52px] items-end gap-[3px]">
        {STEPS_HOURLY.map((v, i) => (
          <m.div
            key={i}
            className="flex-1 rounded-[3px]"
            style={{ background: v / max > 0.6 ? "var(--m-activity)" : v / max > 0.3 ? "var(--m-energy)" : "color-mix(in oklab, var(--m-activity) 30%, transparent)" }}
            initial={{ height: reduce ? `${Math.max((v / max) * 100, 6)}%` : "6%" }}
            animate={{ height: `${Math.max((v / max) * 100, 6)}%` }}
            transition={{ duration: 0.6, delay: reduce ? 0 : 0.05 + i * 0.035, ease }}
          />
        ))}
      </div>
      <div className="mt-auto space-y-1.5">
        {[
          { k: "Kcal activas", v: "486", p: 0.81, c: "var(--m-heart)" },
          { k: "Min. intensos", v: "38", p: 0.63, c: "var(--m-energy)" },
        ].map((x, i) => (
          <div key={x.k}>
            <div className="flex justify-between text-[9px]">
              <span className="text-muted-foreground">{x.k}</span>
              <span className="font-mono tabular" style={{ color: x.c }}>
                {x.v}
              </span>
            </div>
            <div className="mt-0.5 h-1.5 overflow-hidden rounded-full bg-white/[0.07]">
              <m.div
                className="h-full rounded-full"
                style={{ background: x.c }}
                initial={{ width: reduce ? `${x.p * 100}%` : 0 }}
                animate={{ width: `${x.p * 100}%` }}
                transition={{ duration: 0.9, delay: reduce ? 0 : 0.3 + i * 0.12, ease }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
