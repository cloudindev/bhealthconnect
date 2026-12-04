"use client";

import Link from "next/link";
import { m, useScroll, useTransform } from "motion/react";
import { ArrowRight, Footprints, HeartPulse, Moon, ShieldCheck, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BiowOutline, PulseOrb } from "@/components/visuals";
import { WatchMockup } from "./watch-mockup";

type Copy = { title: string; subtitle: string; ctaPrimary: string; ctaSecondary: string; trust: string };

const ease = [0.22, 1, 0.36, 1] as const;

export function Hero({ copy }: { copy: Copy }) {
  const { scrollY } = useScroll();
  const orbY = useTransform(scrollY, [0, 600], [0, 80]);
  const cardY = useTransform(scrollY, [0, 600], [0, -40]);

  return (
    <section className="relative overflow-hidden">
      <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(60%_50%_at_70%_30%,color-mix(in_oklab,var(--brand)_10%,transparent),transparent)]" />
      <div className="container-site grid items-center gap-12 pb-20 pt-16 md:grid-cols-12 md:pb-28 md:pt-24">
        <div className="md:col-span-6 lg:col-span-6">
          <h1
            className="text-[2.75rem] font-semibold leading-[1.02] tracking-[-0.045em] sm:text-6xl lg:text-7xl"
          >
            <span className="text-gradient">{copy.title}</span>
          </h1>
          <p className="mt-6 max-w-lg text-lg text-muted-foreground">{copy.subtitle}</p>
          <m.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.25, ease }}
            className="mt-9 flex flex-wrap gap-3"
          >
            <Button asChild size="lg" className="h-12 rounded-full px-6 text-base">
              <Link href="/registro">
                {copy.ctaPrimary} <ArrowRight className="size-4" />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="h-12 rounded-full px-6 text-base">
              <Link href="/#como-funciona">{copy.ctaSecondary}</Link>
            </Button>
          </m.div>
          <p className="mt-8 flex items-center gap-2 text-xs text-muted-foreground">
            <ShieldCheck className="size-4 text-brand" /> {copy.trust}
          </p>
        </div>

        <div className="relative isolate md:col-span-6">
          <m.div style={{ y: orbY }} className="pointer-events-none absolute inset-0 -z-10 flex items-center justify-center">
            <PulseOrb className="w-[120%] max-w-[600px] opacity-70" />
          </m.div>
          <m.div
            style={{ y: cardY }}
            initial={{ opacity: 0, y: 40, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 1.1, delay: 0.3, ease }}
            className="relative z-10 mx-auto w-fit py-4"
          >
            <div className="loop loop-float">
              <WatchMockup />
            </div>

            {/* chips de sincronización flotando alrededor del reloj */}
            <MetricChip Icon={Moon} color="var(--m-sleep)" label="Sueño" detail="7h 42m" className="-left-24 top-[9%] hidden xl:flex" delay={1.1} />
            <MetricChip Icon={HeartPulse} color="var(--m-hrv)" label="HRV" detail="64 ms" className="-right-32 top-[42%] hidden xl:flex" delay={1.35} />
            <MetricChip Icon={Footprints} color="var(--m-activity)" label="Pasos" detail="7.912" className="-left-20 bottom-[9%] hidden xl:flex" delay={1.6} />
          </m.div>
        </div>
      </div>

      {/* silueta del dispositivo biow: abajo a la derecha, cortada por el borde inferior del hero */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 hidden md:block" aria-hidden>
        <div className="container-site relative">
          <div className="absolute -bottom-3 right-0 w-[150px] lg:w-[165px] xl:-right-16 xl:w-[220px]">
            <BiowOutline delay={1.4} />
          </div>
        </div>
      </div>
    </section>
  );
}

function MetricChip({
  Icon,
  color,
  label,
  detail,
  className,
  delay,
}: {
  Icon: LucideIcon;
  color: string;
  label: string;
  detail: string;
  className?: string;
  delay: number;
}) {
  return (
    <m.div
      aria-hidden
      initial={{ opacity: 0, y: 10, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.7, delay, ease }}
      className={`glass absolute z-20 items-center gap-3 rounded-2xl border py-2 pl-2 pr-4 ${className ?? ""}`}
      style={{ boxShadow: `0 0 0 1px color-mix(in oklab, ${color} 22%, transparent), 0 20px 50px -20px color-mix(in oklab, ${color} 45%, transparent)` }}
    >
      <span
        className="flex size-9 items-center justify-center rounded-xl"
        style={{ background: `color-mix(in oklab, ${color} 18%, transparent)`, color }}
      >
        <Icon className="size-[18px]" strokeWidth={2.2} />
      </span>
      <div className="leading-tight">
        <p className="text-[11px] text-muted-foreground">{label}</p>
        <p className="font-mono text-sm font-medium tabular" style={{ color }}>
          {detail}
        </p>
      </div>
    </m.div>
  );
}
