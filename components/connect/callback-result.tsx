"use client";

import Link from "next/link";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { m } from "motion/react";
import { Button } from "@/components/ui/button";
import { SuccessCheck } from "@/components/visuals";

export function CallbackResult({ connected, all, returnTo }: { connected: string[]; all: string[]; returnTo: string }) {
  const router = useRouter();
  useEffect(() => {
    const t = setTimeout(() => router.replace(returnTo), 3500);
    return () => clearTimeout(t);
  }, [router, returnTo]);

  const title = connected.length ? `${connected.join(", ")} conectado` : all.length ? "Conexión comprobada" : "Casi listo";
  const body = connected.length
    ? "A partir de ahora tus datos llegarán solos, en segundo plano."
    : all.length
      ? `Fuentes activas: ${all.join(", ")}.`
      : "Aún no vemos la autorización. Si cancelaste el proceso, puedes intentarlo de nuevo.";

  return (
    <div className="flex flex-col items-center text-center">
      <SuccessCheck size={112} />
      <m.h1 initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }} className="mt-8 text-4xl font-semibold">
        {title}
      </m.h1>
      <m.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.7 }} className="mt-3 max-w-sm text-muted-foreground">
        {body}
      </m.p>
      <Button asChild className="mt-10 rounded-full">
        <Link href={returnTo}>Continuar</Link>
      </Button>
    </div>
  );
}
