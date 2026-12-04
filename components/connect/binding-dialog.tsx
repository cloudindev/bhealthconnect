"use client";

import { useEffect, useState, useTransition } from "react";
import { m } from "motion/react";
import { ExternalLink, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { startBindingAction, type BindingState } from "@/app/connect/actions";

type Platform = "ios" | "android" | "other";

/**
 * Apple Health y Health Connect no tienen API en la nube: los datos solo se pueden
 * leer desde una app del teléfono (la de ROOK). Este diálogo reduce el flujo al mínimo:
 * en el teléfono correcto, un solo botón (el enlace universal de ROOK abre la app o,
 * si no está instalada, su página con el enlace a la tienda); en otro dispositivo, un QR.
 */
const APPS: Record<string, { platform: Exclude<Platform, "other">; phone: string; store: { label: string; url: string } }> = {
  "Apple Health": {
    platform: "ios",
    phone: "iPhone",
    // Enlaces que usa la propia página de vinculación de ROOK
    store: { label: "App Store", url: "https://apps.apple.com/app/id6738231742" },
  },
  "Health Connect": {
    platform: "android",
    phone: "móvil Android",
    store: { label: "Google Play", url: "https://play.google.com/store/apps/details?id=io.tryrook.app" },
  },
};

function detectPlatform(): Platform {
  const ua = navigator.userAgent;
  if (/iPhone|iPod/.test(ua)) return "ios";
  if (/Android/.test(ua)) return "android";
  return "other";
}

export function BindingDialog({ source, token, open, onOpenChange }: { source: string; token?: string; open: boolean; onOpenChange: (o: boolean) => void }) {
  const [state, setState] = useState<BindingState>({});
  const [pending, start] = useTransition();
  const [platform, setPlatform] = useState<Platform>("other");
  const app = APPS[source] ?? APPS["Apple Health"]!;
  const onRightPhone = platform === app.platform;

  useEffect(() => setPlatform(detectPlatform()), []);

  useEffect(() => {
    if (!open) return;
    setState({});
    start(async () => {
      try {
        setState(await startBindingAction(source, token));
      } catch {
        setState({ error: "No se ha podido preparar la conexión. Recarga la página e inténtalo de nuevo." });
      }
    });
  }, [open, source, token]);

  const steps = onRightPhone
    ? ["Pulsa «Conectar».", "Si te lo pide, instala la app gratuita de ROOK. Es un momento.", "Acepta los permisos de salud y listo."]
    : [`Escanea el código con la cámara de tu ${app.phone}.`, "Si te lo pide, instala la app gratuita de ROOK.", "Acepta los permisos de salud y listo."];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md rounded-3xl border bg-surface">
        <DialogHeader>
          <DialogTitle className="text-2xl">Conectar {source}</DialogTitle>
          <DialogDescription>
            {source === "Apple Health" ? "Apple" : "Android"} solo deja compartir los datos de salud desde una app del {app.phone}. Usamos la de ROOK, nuestro socio de
            integración: se configura una vez y después funciona sola, en segundo plano.
          </DialogDescription>
        </DialogHeader>

        {platform !== "other" && !onRightPhone && (
          <p className="rounded-xl border border-warn/30 bg-warn/10 px-4 py-3 text-sm">
            {source} solo funciona en {app.phone}. Abre esta página en tu {app.phone} o escanea el código con él.
          </p>
        )}

        <ol className="space-y-2 text-sm">
          {steps.map((s, i) => (
            <m.li key={s} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.05 + i * 0.08 }} className="flex gap-3">
              <span className="grid size-6 shrink-0 place-items-center rounded-full border bg-surface-2 text-xs font-medium text-brand">{i + 1}</span>
              <span className="pt-0.5 text-muted-foreground">{s}</span>
            </m.li>
          ))}
        </ol>

        <div className="flex min-h-40 flex-col items-center justify-center rounded-2xl border bg-card p-5">
          {pending && <Loader2 className="size-6 animate-spin text-muted-foreground" aria-label="Preparando la conexión" />}
          {state.error && <p className="text-center text-sm text-danger">{state.error}</p>}
          {!pending && state.link && onRightPhone && (
            <>
              <Button asChild size="lg" className="w-full rounded-full">
                {/* Misma pestaña: así iOS/Android pasan el enlace universal a la app si está instalada */}
                <a href={state.link}>Conectar {source}</a>
              </Button>
              <a href={app.store.url} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground">
                ¿No se abre? Instala la app de ROOK en {app.store.label} <ExternalLink className="size-3" aria-hidden />
              </a>
            </>
          )}
          {!pending && state.qr && !onRightPhone && (
            <>
              <m.div initial={{ opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1 }} transition={{ type: "spring", stiffness: 200, damping: 18 }} className="rounded-2xl bg-white p-3">
                {/* eslint-disable-next-line @next/next/no-img-element -- data URL generada por ROOK */}
                <img src={state.qr} alt={`Código QR para conectar ${source} desde tu ${app.phone}`} width={176} height={176} className="size-44" />
              </m.div>
              <p className="mt-3 text-center text-xs text-muted-foreground">Apunta la cámara de tu {app.phone} al código.</p>
            </>
          )}
        </div>

        {source === "Apple Health" && (
          <p className="rounded-xl border bg-card px-4 py-3 text-xs text-muted-foreground">
            <span className="font-medium text-foreground">¿Apple Watch?</span> Hazlo desde el iPhone con el que está emparejado: los datos del reloj llegan a través de
            él. No hay que instalar nada en el reloj.
          </p>
        )}
        <p className="text-xs text-muted-foreground">Cuando la app envíe los primeros datos, verás {source} como conectado aquí.</p>
      </DialogContent>
    </Dialog>
  );
}
