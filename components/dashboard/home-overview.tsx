"use client";

import { useOptimistic, useState, useTransition } from "react";
import Link from "next/link";
import { Activity, ArrowDownRight, ArrowRight, ArrowUpRight, BatteryCharging, Brain, ChevronRight, Footprints, HeartPulse, Moon, PersonStanding, type LucideIcon } from "lucide-react";
import { toast } from "sonner";
import { setBodyFigureAction } from "@/app/app/(main)/ajustes/actions";
import { callAction } from "@/lib/actions/call";
import { cn } from "@/lib/utils";
import type { BodyFigure, Focus } from "./body-hologram";
import { Hologram3D } from "./hologram/hologram-3d";
import { AreaTrend, Gauge, MiniBars, RangeBar, SegmentRing, SegmentScale } from "./mini-charts";

type Tile = { value: string; delta: string | null; good: boolean | null; hint: string; href: string; sample: boolean };

export type OverviewData = {
  figure: BodyFigure;
  body: { source: string | null; heightCm: number | null; weightKg: number | null; bmi: number | null; height: string; weight: string; bmiText: string; sample: boolean };
  sleep: Tile & { avgMin: number | null; goalMin: number; stages: Array<{ key: string; label: string; min: number; text: string; color: string }> };
  hr: Tile & { avg: number | null; min: number | null; max: number | null };
  hrv: Tile & { series: number[]; base: number | null; baseText: string };
  steps: Tile & { avg: number | null; goal: number; last: Array<{ label: string; value: number }> };
  recovery: Tile & { score: number | null; label: string };
  stress: Tile & { avg: number | null };
};

const CAPTION: Record<Focus, string> = {
  sleep: "Sueño · descanso de tu mente y tu cuerpo",
  hr: "Corazón · frecuencia en reposo",
  hrv: "Corazón · variabilidad entre latidos",
  steps: "Piernas · actividad diaria",
  recovery: "Cuerpo entero · recuperación",
  stress: "Sistema nervioso · estrés",
  body: "Medidas corporales",
};

function Delta({ t }: { t: Tile }) {
  if (!t.delta) return <span className="text-xs text-muted-foreground">{t.hint}</span>;
  const Arrow = t.delta.startsWith("+") ? ArrowUpRight : t.delta.startsWith("−") ? ArrowDownRight : ArrowRight;
  return (
    <span className={cn("inline-flex items-center gap-0.5 text-xs", t.good === true ? "text-brand" : t.good === false ? "text-warn" : "text-muted-foreground")}>
      <Arrow className="size-3.5" aria-hidden />
      {t.delta}
      <span className="sr-only">{t.good === true ? " (mejor que el periodo anterior)" : t.good === false ? " (peor que el periodo anterior)" : ""}</span>
    </span>
  );
}

/** Icono redondo con el color de la métrica (como en la home). */
function MetricIcon({ Icon, color }: { Icon: LucideIcon; color: string }) {
  return (
    <span aria-hidden className="grid size-7 shrink-0 place-items-center rounded-full" style={{ background: `color-mix(in oklab, ${color} 18%, transparent)`, color }}>
      <Icon className="size-3.5" strokeWidth={2.2} />
    </span>
  );
}

const ICONS: Record<Focus, { Icon: LucideIcon; color: string }> = {
  sleep: { Icon: Moon, color: "var(--m-sleep)" },
  hr: { Icon: HeartPulse, color: "var(--m-heart)" },
  hrv: { Icon: Activity, color: "var(--m-hrv)" },
  steps: { Icon: Footprints, color: "var(--m-activity)" },
  recovery: { Icon: BatteryCharging, color: "var(--m-recovery)" },
  stress: { Icon: Brain, color: "var(--warn)" },
  body: { Icon: PersonStanding, color: "#5fd4ff" },
};

function Widget({
  id,
  title,
  tile,
  focus,
  active,
  onSelect,
  onPreview,
  children,
  className,
}: {
  id: Focus;
  title: string;
  tile: Tile;
  focus: Focus | null;
  active: boolean;
  onSelect: (f: Focus) => void;
  onPreview: (f: Focus | null) => void;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "group relative rounded-2xl border bg-card p-4 transition-colors",
        active ? "border-brand/60 bg-brand/[0.04]" : focus === id ? "border-foreground/20" : "hover:border-foreground/15",
        className,
      )}
      onMouseEnter={() => onPreview(id)}
      onMouseLeave={() => onPreview(null)}
    >
      {/* Botón que cubre la tarjeta: selecciona la zona del holograma */}
      <button
        type="button"
        aria-pressed={active}
        aria-label={`${title}: ${tile.value}. Resaltar en la figura`}
        onClick={() => onSelect(id)}
        onFocus={() => onPreview(id)}
        onBlur={() => onPreview(null)}
        className="absolute inset-0 rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
      />
      <div className="pointer-events-none relative">
        <div className="flex items-center justify-between gap-2">
          <p className="flex min-w-0 items-center gap-2 text-xs text-muted-foreground">
            <MetricIcon {...ICONS[id]} />
            <span className="truncate">{title}</span>
            {tile.sample && <span className="shrink-0 rounded-full border border-warn/40 px-1.5 py-px text-[10px] text-warn">Ejemplo</span>}
          </p>
          <Link href={tile.href} className="pointer-events-auto -m-1 inline-flex items-center rounded-md p-1 text-xs text-muted-foreground opacity-70 hover:text-foreground hover:opacity-100">
            Ver <ChevronRight className="size-3.5" aria-hidden />
          </Link>
        </div>
        {children}
      </div>
    </div>
  );
}

export function HomeOverview({ data }: { data: OverviewData }) {
  const [selected, setSelected] = useState<Focus | null>(null);
  const [preview, setPreview] = useState<Focus | null>(null);
  const [figure, setFigureOptimistic] = useOptimistic(data.figure);
  const [, start] = useTransition();
  const focus = preview ?? selected;
  const select = (f: Focus) => setSelected((cur) => (cur === f ? null : f));
  const w = { focus, onSelect: select, onPreview: setPreview };

  const pickFigure = (f: "female" | "male") =>
    start(async () => {
      setFigureOptimistic(f);
      const r = await callAction(() => setBodyFigureAction(f));
      if (!r.ok) toast.error(r.error ?? "No se ha podido guardar");
    });

  const { sleep, hr, hrv, steps, recovery, stress, body } = data;
  const hrLo = hr.min !== null ? Math.floor((hr.min - 4) / 5) * 5 : 0;
  const hrHi = hr.max !== null ? Math.ceil((hr.max + 4) / 5) * 5 : 100;

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(300px,5fr)_7fr]">
      {/* ── Holograma ── */}
      <section aria-label="Tu figura" className="relative flex flex-col overflow-hidden rounded-3xl border bg-card p-5 lg:sticky lg:top-6 lg:self-start">
        <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_45%,rgba(95,212,255,0.12),transparent_65%)]" />
        <div className="relative flex items-center justify-between gap-3">
          <p className="flex items-center gap-2 text-xs uppercase tracking-wider text-muted-foreground">
            <MetricIcon {...ICONS.body} />
            Tu cuerpo
          </p>
          <div role="radiogroup" aria-label="Figura" className="flex rounded-full border p-0.5 text-xs">
            {(
              [
                ["female", "Mujer"],
                ["male", "Hombre"],
              ] as const
            ).map(([v, label]) => (
              <button
                key={v}
                type="button"
                role="radio"
                aria-checked={figure === v}
                onClick={() => pickFigure(v)}
                className={cn("rounded-full px-2.5 py-1 transition-colors", figure === v ? "bg-surface-2 text-foreground" : "text-muted-foreground hover:text-foreground")}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        {figure === null && <p className="relative mt-2 text-xs text-muted-foreground">Elige la figura: tu wearable no nos dice tu sexo.</p>}

        <div className="relative mx-auto mt-2 aspect-[1/2] w-full max-w-[170px] sm:max-w-[240px]">
          <Hologram3D figure={figure} bmi={body.bmi} heightCm={body.heightCm} focus={focus} bpm={hr.avg} />
        </div>
        <p aria-live="polite" className="relative mt-1 min-h-5 text-center text-xs text-muted-foreground">
          {focus ? CAPTION[focus] : "Selecciona un widget para verlo en tu cuerpo"}
        </p>

        <button
          type="button"
          aria-pressed={selected === "body"}
          onClick={() => select("body")}
          onMouseEnter={() => setPreview("body")}
          onMouseLeave={() => setPreview(null)}
          className={cn(
            "relative mt-4 grid grid-cols-3 divide-x rounded-2xl border text-left transition-colors",
            selected === "body" ? "border-brand/60 bg-brand/[0.04]" : "hover:border-foreground/15",
          )}
        >
          {[
            ["Altura", body.height],
            ["Peso", body.weight],
            ["IMC", body.bmiText],
          ].map(([k, v]) => (
            <span key={k} className="px-3 py-2.5">
              <span className="block text-[11px] text-muted-foreground">
                {k}
                {body.sample && k !== "Altura" && <span className="sr-only"> (ejemplo)</span>}
              </span>
              <span className="font-mono text-sm font-semibold tabular-nums">{v}</span>
            </span>
          ))}
        </button>
        <div className="relative mt-3">
          <SegmentScale
            value={body.bmi}
            min={15}
            max={35}
            segments={[
              { to: 18.5, label: "Bajo", color: "var(--brand-2)" },
              { to: 25, label: "Normal", color: "var(--brand)" },
              { to: 30, label: "Sobrepeso", color: "var(--warn)" },
              { to: 35, label: "Obesidad", color: "var(--danger)" },
            ]}
          />
        </div>
        {body.source && <p className="mt-2 text-[11px] text-muted-foreground">Medidas de {body.source}</p>}
      </section>

      {/* ── Widgets ── */}
      <div className="grid content-start gap-3 sm:grid-cols-2">
        <Widget id="sleep" title="Sueño" tile={sleep} active={selected === "sleep"} {...w}>
          <div className="mt-3 flex items-center gap-4">
            <SegmentRing total={Math.max(sleep.goalMin, sleep.avgMin ?? 0)} segments={sleep.stages.length ? sleep.stages.map((s) => ({ value: s.min, color: s.color })) : [{ value: sleep.avgMin ?? 0, color: "var(--m-sleep)" }]}>
              <div>
                <p className="font-mono text-base font-semibold tabular-nums">{sleep.value}</p>
                <p className="text-[10px] text-muted-foreground">de {Math.round(sleep.goalMin / 60)} h</p>
              </div>
            </SegmentRing>
            <div className="min-w-0 flex-1 space-y-1">
              {sleep.stages.length ? (
                sleep.stages.map((s) => (
                  <p key={s.key} className="flex items-center gap-1.5 text-xs">
                    <span className="size-2 shrink-0 rounded-full" style={{ background: s.color }} />
                    <span className="text-muted-foreground">{s.label}</span>
                    <span className="ml-auto font-mono tabular-nums">{s.text}</span>
                  </p>
                ))
              ) : (
                <p className="text-xs text-muted-foreground">Sin detalle de fases</p>
              )}
              <div className="pt-1">
                <Delta t={sleep} />
              </div>
            </div>
          </div>
        </Widget>

        <Widget id="hr" title="FC en reposo" tile={hr} active={selected === "hr"} {...w}>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums">{hr.value}</p>
          <Delta t={hr} />
          {hr.min !== null && hr.max !== null && hr.avg !== null ? (
            <div className="mt-4">
              <RangeBar min={hr.min} max={hr.max} avg={hr.avg} lo={hrLo} hi={hrHi} color="var(--m-heart)" />
              <p className="mt-1.5 flex justify-between text-[11px] text-muted-foreground">
                <span>mín {Math.round(hr.min)}</span>
                <span>rango del periodo</span>
                <span>máx {Math.round(hr.max)}</span>
              </p>
            </div>
          ) : null}
        </Widget>

        <Widget id="hrv" title="Variabilidad cardiaca (HRV)" tile={hrv} active={selected === "hrv"} {...w}>
          <div className="mt-1 flex items-baseline gap-2">
            <p className="font-mono text-2xl font-semibold tabular-nums">{hrv.value}</p>
            <Delta t={hrv} />
          </div>
          <AreaTrend values={hrv.series} base={hrv.base} color="var(--m-hrv)" className="mt-2 h-14 w-full" />
          <p className="mt-1 flex items-center gap-1.5 text-[11px] text-muted-foreground">
            <span className="inline-block w-3 border-t border-dashed border-muted-foreground" /> tu habitual {hrv.baseText}
          </p>
        </Widget>

        <Widget id="steps" title="Pasos" tile={steps} active={selected === "steps"} {...w}>
          <div className="mt-3 flex items-center gap-4">
            <SegmentRing total={steps.goal} size={88} segments={[{ value: steps.avg ?? 0, color: "var(--m-activity)" }]}>
              <div>
                <p className="font-mono text-sm font-semibold tabular-nums">{steps.avg !== null ? `${Math.round((steps.avg / steps.goal) * 100)} %` : "—"}</p>
                <p className="text-[10px] text-muted-foreground">objetivo</p>
              </div>
            </SegmentRing>
            <div className="min-w-0 flex-1">
              <p className="font-mono text-lg font-semibold tabular-nums">
                {steps.value} <span className="text-xs font-normal text-muted-foreground">/día</span>
              </p>
              {steps.last.length > 1 && <MiniBars bars={steps.last} goal={steps.goal} color="var(--m-activity)" />}
            </div>
          </div>
        </Widget>

        <Widget id="recovery" title="Recuperación" tile={recovery} active={selected === "recovery"} {...w}>
          <div className="mt-2 flex flex-col items-center">
            <div className="relative">
              <Gauge
                value={recovery.score}
                zones={[
                  { to: 45, color: "var(--warn)" },
                  { to: 70, color: "var(--muted)" },
                  { to: 100, color: "var(--m-recovery)" },
                ]}
              />
              <p className="absolute inset-x-0 bottom-0 text-center font-mono text-2xl font-semibold tabular-nums">{recovery.value}</p>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">{recovery.label}</p>
            <Delta t={recovery} />
          </div>
        </Widget>

        <Widget id="stress" title="Estrés" tile={stress} active={selected === "stress"} {...w}>
          <div className="mt-1 flex items-baseline gap-2">
            <p className="font-mono text-2xl font-semibold tabular-nums">{stress.value}</p>
            {stress.avg !== null && <span className="text-xs text-muted-foreground">de 100</span>}
          </div>
          <Delta t={stress} />
          <div className="mt-4">
            {stress.avg !== null ? (
              <SegmentScale
                value={stress.avg}
                min={0}
                max={100}
                segments={[
                  { to: 25, label: "Reposo", color: "var(--brand-2)" },
                  { to: 50, label: "Bajo", color: "var(--brand)" },
                  { to: 75, label: "Medio", color: "var(--warn)" },
                  { to: 100, label: "Alto", color: "var(--danger)" },
                ]}
              />
            ) : (
              <p className="text-xs text-muted-foreground">Tu dispositivo no mide el estrés.</p>
            )}
          </div>
        </Widget>
      </div>
    </div>
  );
}
