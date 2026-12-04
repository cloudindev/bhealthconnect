"use client";

import Link from "next/link";
import { m } from "motion/react";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SignalWaves, SuccessCheck } from "@/components/visuals";

export function DoneStep({ name }: { name: string }) {
  return (
    <div className="relative mt-16 overflow-hidden rounded-[2rem] border bg-card px-6 py-16 text-center">
      <SignalWaves className="absolute inset-x-0 bottom-0 h-40 opacity-60" />
      <div className="relative flex flex-col items-center">
        <SuccessCheck size={112} />
        <m.h1 initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6, duration: 0.6 }} className="mt-8 text-4xl font-semibold sm:text-5xl">
          Todo listo{name ? `, ${name}` : ""}.
        </m.h1>
        <m.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.8 }} className="mt-4 max-w-md text-lg text-muted-foreground">
          Tus datos empezarán a llegar en segundo plano. Los primeros suelen aparecer tras la primera noche.
        </m.p>
        <m.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1 }}>
          <Button asChild size="lg" className="mt-10 h-12 rounded-full px-7">
            <Link href="/app">
              Ir a mi panel <ArrowRight className="size-4" />
            </Link>
          </Button>
        </m.div>
      </div>
    </div>
  );
}
