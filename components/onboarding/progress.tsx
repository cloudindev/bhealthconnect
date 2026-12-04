"use client";

import { m } from "motion/react";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

const LABELS = ["Perfil", "Consentimiento", "Wearables", "Tu biow"];

/** Progreso por tramos: uno por paso, el actual se rellena con animación. */
export function OnboardingProgress({ step }: { step: number }) {
  return (
    <ol className="grid grid-cols-4 gap-2" aria-label="Progreso">
      {LABELS.map((l, i) => {
        const n = i + 1;
        const done = step > n;
        const current = step === n;
        return (
          <li key={l} aria-current={current ? "step" : undefined} className="min-w-0">
            <div className="h-1 overflow-hidden rounded-full bg-surface-2">
              <m.div
                className="h-full rounded-full bg-gradient-to-r from-brand to-brand-2"
                initial={false}
                animate={{ width: done ? "100%" : current ? "45%" : "0%" }}
                transition={{ type: "spring", stiffness: 110, damping: 20 }}
              />
            </div>
            <p className={cn("mt-2 flex items-center gap-1.5 truncate text-xs", current ? "text-foreground" : "text-muted-foreground")}>
              {done && <Check className="size-3 shrink-0 text-brand" aria-hidden />}
              <span className="truncate">{l}</span>
              {done && <span className="sr-only">(completado)</span>}
            </p>
          </li>
        );
      })}
    </ol>
  );
}
