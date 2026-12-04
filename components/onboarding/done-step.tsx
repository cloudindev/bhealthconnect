"use client";

import Link from "next/link";
import { m } from "motion/react";
import { ArrowRight, Check, Minus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SuccessCheck } from "@/components/visuals";

const ease = [0.22, 1, 0.36, 1] as const;

/** Final: resumen de lo hecho y salida al panel (el holograma completo está a la derecha). */
export function DoneStep({ name, items }: { name: string; items: Array<{ label: string; done: boolean; hint?: string }> }) {
  return (
    <div>
      <SuccessCheck size={88} />
      <m.h1 initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5, duration: 0.6, ease }} className="mt-8 text-balance text-4xl font-semibold tracking-tight sm:text-5xl">
        Todo listo{name ? `, ${name}` : ""}.
      </m.h1>
      <m.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.7 }} className="mt-4 max-w-md text-lg text-muted-foreground">
        Tus datos llegarán en segundo plano. Los primeros suelen aparecer tras la primera noche.
      </m.p>
      <ul className="mt-8 grid gap-2">
        {items.map((it, i) => (
          <m.li
            key={it.label}
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.85 + i * 0.1, ease }}
            className="flex items-center gap-3 rounded-xl border bg-card/60 px-4 py-3 text-sm"
          >
            <span className={it.done ? "grid size-6 place-items-center rounded-full bg-brand text-primary-foreground" : "grid size-6 place-items-center rounded-full border text-muted-foreground"}>
              {it.done ? <Check className="size-3.5" aria-hidden /> : <Minus className="size-3.5" aria-hidden />}
            </span>
            <span className="flex-1">{it.label}</span>
            {it.hint && (
              <Link href="/app/dispositivos" className="text-xs text-brand hover:underline">
                {it.hint}
              </Link>
            )}
          </m.li>
        ))}
      </ul>
      <m.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.3 }}>
        <Button asChild size="lg" className="mt-10 h-12 rounded-full px-7">
          <Link href="/app">
            Ir a mi panel <ArrowRight className="size-4" />
          </Link>
        </Button>
      </m.div>
    </div>
  );
}
