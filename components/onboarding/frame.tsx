"use client";

import { createContext, useContext, useState } from "react";
import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import type { BodyFigure } from "@/components/dashboard/body-hologram";
import { OnboardingProgress } from "./progress";
import { StepTransition } from "./step-transition";
import { OnboardingVisual } from "./visual";

/** Figura elegida en el paso de perfil: el holograma de la derecha la refleja al momento. */
const FigureCtx = createContext<{ figure: BodyFigure; setFigure: (f: BodyFigure) => void }>({ figure: null, setFigure: () => {} });
export const useOnboardingFigure = () => useContext(FigureCtx);

/**
 * Marco del onboarding: a la izquierda el paso (cabecera, progreso, contenido); a la
 * derecha, en pantallas grandes, una ilustración animada propia de cada paso.
 */
export function OnboardingFrame({ step, initialFigure, onboarded, children }: { step: number; initialFigure: BodyFigure; onboarded: boolean; children: React.ReactNode }) {
  const [figure, setFigure] = useState<BodyFigure>(initialFigure);
  const inSteps = step >= 1 && step <= 4;
  return (
    <FigureCtx.Provider value={{ figure, setFigure }}>
      <div className="relative min-h-dvh overflow-hidden">
        {/* Fondo: brillos de marca muy difuminados */}
        <div aria-hidden className="pointer-events-none absolute -left-40 -top-40 size-[520px] rounded-full bg-brand/10 blur-[120px]" />
        <div aria-hidden className="pointer-events-none absolute -bottom-48 right-1/3 size-[480px] rounded-full bg-brand-2/10 blur-[120px]" />

        <div className="relative mx-auto grid min-h-dvh max-w-[1400px] lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          {/* ── Columna del paso ── */}
          <div className="flex min-h-dvh flex-col px-5 sm:px-10 lg:px-14 xl:px-20">
            <header className="flex h-20 items-center justify-between">
              <Logo href={null} />
              <div className="flex items-center gap-3">
                {inSteps && <span className="hidden font-mono text-xs text-muted-foreground sm:inline">Paso {step} de 4</span>}
                {onboarded && step < 5 && (
                  <Button asChild variant="ghost" size="sm">
                    <Link href="/app">Ir a mi panel</Link>
                  </Button>
                )}
              </div>
            </header>
            {inSteps && <OnboardingProgress step={step} />}
            {/* Ilustración compacta en móvil (solo en los pasos donde aporta) */}
            {(step === 0 || step === 1) && (
              <div className="mx-auto mt-6 h-56 w-full max-w-xs lg:hidden">
                <OnboardingVisual step={step} figure={figure} compact />
              </div>
            )}
            <main id="main" className="flex flex-1 flex-col justify-center py-10 lg:py-14">
              <StepTransition step={step}>{children}</StepTransition>
            </main>
          </div>

          {/* ── Ilustración ── */}
          <aside aria-hidden className="sticky top-0 hidden h-dvh p-6 lg:block">
            <div className="relative h-full overflow-hidden rounded-[2rem] border bg-card/60">
              <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_40%,rgba(95,212,255,0.12),transparent_60%)]" />
              <OnboardingVisual step={step} figure={figure} />
            </div>
          </aside>
        </div>
      </div>
    </FigureCtx.Provider>
  );
}

/** Título y subtítulo de cada paso, con el mismo ritmo en todos. */
export function StepHeading({ eyebrow, title, subtitle }: { eyebrow?: string; title: string; subtitle?: string }) {
  return (
    <div className="mb-8">
      {eyebrow && <p className="mb-3 font-mono text-xs uppercase tracking-[0.2em] text-brand">{eyebrow}</p>}
      <h1 className="text-balance text-4xl font-semibold tracking-tight sm:text-5xl">{title}</h1>
      {subtitle && <p className="mt-4 max-w-lg text-pretty text-lg text-muted-foreground">{subtitle}</p>}
    </div>
  );
}
