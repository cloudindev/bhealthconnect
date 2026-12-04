"use client";

import { m } from "motion/react";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

const LABELS = ["Perfil", "Consentimiento", "Wearables", "Tu biow"];

export function OnboardingProgress({ step }: { step: number }) {
  const pct = Math.min(100, ((step - 1) / LABELS.length) * 100);
  return (
    <div className="space-y-4">
      <div className="h-1 overflow-hidden rounded-full bg-surface-2" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(pct)} aria-label="Progreso">
        <m.div className="h-full rounded-full bg-gradient-to-r from-brand to-brand-2" initial={false} animate={{ width: `${pct}%` }} transition={{ type: "spring", stiffness: 120, damping: 20 }} />
      </div>
      <ol className="grid grid-cols-4 gap-2 text-xs">
        {LABELS.map((l, i) => {
          const n = i + 1;
          const done = step > n;
          const current = step === n;
          return (
            <li key={l} className={cn("flex items-center gap-2", current ? "text-foreground" : "text-muted-foreground")} aria-current={current ? "step" : undefined}>
              <span className={cn("grid size-5 shrink-0 place-items-center rounded-full border font-mono text-[10px]", done && "border-brand bg-brand text-primary-foreground", current && "border-brand text-brand")}>
                {done ? <Check className="size-3" /> : n}
              </span>
              <span className="hidden truncate sm:inline">{l}</span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
