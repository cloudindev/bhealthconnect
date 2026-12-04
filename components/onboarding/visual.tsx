"use client";

import { AnimatePresence, m } from "motion/react";
import { Activity, Footprints, HeartPulse, Lock, Moon, MapPin, ShieldCheck, Smartphone, Watch, Download } from "lucide-react";
import { Hologram3D } from "@/components/dashboard/hologram/hologram-3d";
import type { BodyFigure } from "@/components/dashboard/body-hologram";
import { BiowIcon } from "@/components/visuals/biow-icon";
import { DeviceConstellation } from "@/components/visuals/device-constellation";
import { cn } from "@/lib/utils";

const ease = [0.22, 1, 0.36, 1] as const;

type Point = { Icon: typeof Lock; text: string };
const CAPTIONS: Record<number, { title: string; points: Point[] }> = {
  0: {
    title: "Tu cuerpo, tus datos, un solo panel",
    points: [
      { Icon: Moon, text: "Sueño, corazón, actividad y cuerpo juntos" },
      { Icon: Activity, text: "Siempre comparado con tu propia línea base" },
      { Icon: ShieldCheck, text: "Tú decides qué se comparte" },
    ],
  },
  1: {
    title: "Tu figura en el panel",
    points: [
      { Icon: Activity, text: "La silueta usa tu altura y tu peso cuando lleguen" },
      { Icon: HeartPulse, text: "Cada métrica se ilumina en su zona del cuerpo" },
    ],
  },
  2: {
    title: "Tus datos, bajo tu control",
    points: [
      { Icon: MapPin, text: "Alojados en la Unión Europea" },
      { Icon: Lock, text: "A nuestro proveedor no le enviamos tu nombre ni tu email" },
      { Icon: Download, text: "Descarga o borra todo cuando quieras" },
    ],
  },
  3: {
    title: "Todos tus dispositivos, en un sitio",
    points: [
      { Icon: Watch, text: "Garmin, Oura, Google, Fitbit, Polar y Withings con un enlace" },
      { Icon: Smartphone, text: "Apple Health y Health Connect con una app gratuita" },
      { Icon: Watch, text: "¿Apple Watch? Sus datos llegan a través de su iPhone" },
    ],
  },
  4: {
    title: "Tu biow, vinculado",
    points: [
      { Icon: ShieldCheck, text: "Solo el número de serie" },
      { Icon: Activity, text: "Pronto verás cómo influye en tu descanso" },
    ],
  },
};

function Chip({ Icon, color, label, value, className, delay }: { Icon: typeof Lock; color: string; label: string; value: string; className?: string; delay: number }) {
  return (
    <m.div
      initial={{ opacity: 0, y: 10, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.7, delay, ease }}
      className={cn("glass absolute z-10 flex items-center gap-2.5 rounded-2xl border py-1.5 pl-1.5 pr-3.5", className)}
      style={{ boxShadow: `0 0 0 1px color-mix(in oklab, ${color} 22%, transparent), 0 18px 40px -20px color-mix(in oklab, ${color} 50%, transparent)` }}
    >
      <span className="grid size-8 place-items-center rounded-xl" style={{ background: `color-mix(in oklab, ${color} 18%, transparent)`, color }}>
        <Icon className="size-4" strokeWidth={2.2} />
      </span>
      <span className="leading-tight">
        <span className="block text-[10px] text-muted-foreground">{label}</span>
        <span className="font-mono text-xs font-medium" style={{ color }}>
          {value}
        </span>
      </span>
    </m.div>
  );
}

/** Escudo con anillos: privacidad y consentimiento. */
function PrivacyVisual() {
  return (
    <svg viewBox="0 0 240 240" className="size-[min(70%,360px)]">
      <defs>
        <linearGradient id="ov-shield" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--brand)" stopOpacity="0.35" />
          <stop offset="100%" stopColor="var(--brand-2)" stopOpacity="0.08" />
        </linearGradient>
      </defs>
      {[0, 1, 2].map((i) => (
        <circle key={i} cx="120" cy="120" r="56" fill="none" stroke="var(--brand)" strokeOpacity="0.5" className="loop loop-ping" style={{ animationDelay: `${i * 0.8}s` }} />
      ))}
      <circle cx="120" cy="120" r="92" fill="none" stroke="var(--border)" strokeDasharray="2 6" />
      <m.path
        d="M120 52 172 72v42c0 34-22 60-52 74-30-14-52-40-52-74V72Z"
        fill="url(#ov-shield)"
        stroke="var(--brand)"
        strokeWidth="2"
        strokeLinejoin="round"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 1.4, ease }}
      />
      <rect x="104" y="112" width="32" height="26" rx="5" fill="none" stroke="var(--text)" strokeWidth="2" />
      <path d="M110 112v-8a10 10 0 0 1 20 0v8" fill="none" stroke="var(--text)" strokeWidth="2" />
      <circle cx="120" cy="125" r="3" fill="var(--brand)" />
      {/* datos orbitando */}
      <g className="origin-center animate-[spin_18s_linear_infinite] [transform-box:view-box] motion-reduce:animate-none" style={{ transformOrigin: "120px 120px" }}>
        {[0, 72, 144, 216, 288].map((a) => (
          <circle key={a} cx={120 + 92 * Math.cos((a * Math.PI) / 180)} cy={120 + 92 * Math.sin((a * Math.PI) / 180)} r="3.5" fill="var(--brand-2)" />
        ))}
      </g>
    </svg>
  );
}

export function OnboardingVisual({ step, figure, compact = false }: { step: number; figure: BodyFigure; compact?: boolean }) {
  const caption = CAPTIONS[step];
  const body = (
    <div className="relative grid h-full w-full place-items-center">
      {(step === 0 || step === 1 || step === 5) && (
        <div className={cn("relative aspect-[1/2]", compact ? "h-full" : "h-[78%]")}>
          <Hologram3D figure={figure} bmi={null} heightCm={null} focus={step === 5 ? "recovery" : null} bpm={62} />
          {step === 0 && !compact && (
            <>
              <Chip Icon={Moon} color="var(--m-sleep)" label="Sueño" value="7 h 42" className="-left-28 top-[18%]" delay={0.8} />
              <Chip Icon={HeartPulse} color="var(--m-hrv)" label="Variabilidad" value="64 ms" className="-right-32 top-[38%]" delay={1.05} />
              <Chip Icon={Footprints} color="var(--m-activity)" label="Pasos" value="9.412" className="-left-24 top-[62%]" delay={1.3} />
            </>
          )}
        </div>
      )}
      {step === 2 && <PrivacyVisual />}
      {step === 3 && <DeviceConstellation className="w-[min(82%,460px)]" />}
      {step === 4 && (
        <div className="relative">
          <div className="absolute inset-0 -m-16 rounded-full bg-brand/10 blur-3xl" />
          <BiowIcon className="relative size-64 rounded-[2rem] border-brand/20" stroke={2.6} active />
        </div>
      )}
    </div>
  );
  if (compact) return body;
  return (
    <div className="relative flex h-full flex-col">
      <AnimatePresence mode="wait" initial={false}>
        <m.div key={step === 1 ? 0 : step} className="flex-1" initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.98 }} transition={{ duration: 0.45, ease }}>
          {body}
        </m.div>
      </AnimatePresence>
      {caption && (
        <AnimatePresence mode="wait" initial={false}>
          <m.div key={step} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.35, ease }} className="relative border-t bg-card/40 px-8 py-6 backdrop-blur">
            <p className="font-medium">{caption.title}</p>
            <ul className="mt-3 grid gap-2 text-sm text-muted-foreground">
              {caption.points.map((p) => (
                <li key={p.text} className="flex items-center gap-2.5">
                  <p.Icon className="size-4 shrink-0 text-brand" aria-hidden />
                  {p.text}
                </li>
              ))}
            </ul>
          </m.div>
        </AnimatePresence>
      )}
    </div>
  );
}
