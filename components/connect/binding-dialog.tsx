"use client";

import { useEffect, useState, useTransition } from "react";
import { m } from "motion/react";
import { Download, Loader2, ShieldCheck, Smartphone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { startBindingAction, type BindingState } from "@/app/connect/actions";

const STEPS = [
  { Icon: Download, t: "Instala la app ROOK", d: "Gratuita en App Store y Google Play." },
  { Icon: Smartphone, t: "Abre el enlace o escanea el QR", d: "Tu cuenta biow quedará vinculada automáticamente." },
  { Icon: ShieldCheck, t: "Concede los permisos de salud", d: "Elige qué datos compartes. Después, todo va en segundo plano." },
];

export function BindingDialog({ source, token, open, onOpenChange }: { source: string; token?: string; open: boolean; onOpenChange: (o: boolean) => void }) {
  const [state, setState] = useState<BindingState>({});
  const [pending, start] = useTransition();
  const [mobile, setMobile] = useState(false);

  useEffect(() => {
    setMobile(window.matchMedia("(pointer: coarse)").matches && window.innerWidth < 768);
  }, []);

  useEffect(() => {
    if (!open) return;
    setState({});
    start(async () => setState(await startBindingAction(source, token)));
  }, [open, source, token]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg rounded-3xl border bg-surface">
        <DialogHeader>
          <DialogTitle className="text-2xl">Conectar {source}</DialogTitle>
          <DialogDescription>
            {source} se conecta con la app gratuita de ROOK, nuestro proveedor de integración. Solo tendrás que hacerlo una vez.
          </DialogDescription>
        </DialogHeader>

        <ol className="mt-2 space-y-3">
          {STEPS.map(({ Icon, t, d }, i) => (
            <m.li key={t} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 + i * 0.1 }} className="flex gap-3">
              <span className="grid size-9 shrink-0 place-items-center rounded-xl border bg-surface-2 text-brand">
                <Icon className="size-4" aria-hidden />
              </span>
              <span>
                <span className="block text-sm font-medium">
                  {i + 1}. {t}
                </span>
                <span className="block text-sm text-muted-foreground">{d}</span>
              </span>
            </m.li>
          ))}
        </ol>

        <div className="mt-4 flex min-h-48 flex-col items-center justify-center rounded-2xl border bg-card p-5">
          {pending && <Loader2 className="size-6 animate-spin text-muted-foreground" aria-label="Generando enlace" />}
          {state.error && <p className="text-center text-sm text-danger">{state.error}</p>}
          {!pending && state.qr && (
            <>
              {!mobile && (
                <m.div initial={{ opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1 }} transition={{ type: "spring", stiffness: 200, damping: 18 }} className="rounded-2xl bg-white p-3">
                  {/* eslint-disable-next-line @next/next/no-img-element -- data URL generada por ROOK */}
                  <img src={state.qr} alt="Código QR para vincular la app ROOK" width={176} height={176} className="size-44" />
                </m.div>
              )}
              {state.link && (
                <Button asChild className="mt-4 rounded-full" variant={mobile ? "default" : "outline"}>
                  <a href={state.link} target="_blank" rel="noopener noreferrer">
                    {mobile ? "Abrir la app ROOK" : "O abre el enlace en tu móvil"}
                  </a>
                </Button>
              )}
              {!mobile && <p className="mt-3 text-center text-xs text-muted-foreground">Escanea el código con la cámara de tu móvil.</p>}
            </>
          )}
        </div>
        <p className="text-xs text-muted-foreground">Cuando la app sincronice por primera vez, verás {source} como conectado.</p>
      </DialogContent>
    </Dialog>
  );
}
