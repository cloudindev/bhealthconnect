"use client";

import Link from "next/link";
import { m, useScroll, useTransform } from "motion/react";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PulseOrb } from "@/components/visuals";
import { DashboardMockup } from "./dashboard-mockup";

type Copy = { eyebrow: string; title: string; subtitle: string; ctaPrimary: string; ctaSecondary: string; trust: string };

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
          <m.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease }}
            className="mb-6 inline-flex items-center gap-2 rounded-full border bg-surface px-3 py-1 text-xs text-muted-foreground"
          >
            <span className="size-1.5 animate-pulse-dot rounded-full bg-brand" />
            {copy.eyebrow}
          </m.p>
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

        <div className="relative md:col-span-6">
          <m.div style={{ y: orbY }} className="mx-auto max-w-[340px] sm:max-w-[520px]">
            <PulseOrb />
          </m.div>
          <m.div
            style={{ y: cardY }}
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, delay: 0.5, ease }}
            className="relative mx-auto -mt-20 w-fit sm:absolute sm:-bottom-6 sm:right-0 sm:mt-0 md:-right-4"
          >
            <div className="loop loop-float">
              <DashboardMockup />
            </div>
          </m.div>
        </div>
      </div>
    </section>
  );
}
