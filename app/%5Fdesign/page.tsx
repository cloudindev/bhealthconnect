import { notFound } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Logo } from "@/components/brand/logo";
import {
  BiowDevice,
  CursorGlow,
  DeviceConstellation,
  HeartLine,
  PulseOrb,
  SignalWaves,
  SleepArc,
  StepRings,
  SuccessCheck,
  SyncFlow,
} from "@/components/visuals";

export const metadata = { title: "Sistema de diseño", robots: { index: false } };

const SWATCHES = ["bg", "surface", "surface-2", "border", "text", "muted", "brand", "brand-2", "warn", "danger"];

/** Página interna del sistema de diseño. Solo en desarrollo. */
export default function DesignPage() {
  if (process.env.NODE_ENV === "production") notFound();

  return (
    <main className="container-site space-y-16 py-16">
      <header className="space-y-3">
        <Logo />
        <h1 className="text-5xl font-semibold">Sistema de diseño</h1>
        <p className="max-w-xl text-muted-foreground">
          Tokens, tipografía, componentes y visuales animados. Activa “reducir movimiento” en el sistema para ver la versión estática.
        </p>
      </header>

      <section className="space-y-4">
        <h2 className="text-2xl font-semibold">Color</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          {SWATCHES.map((s) => (
            <div key={s} className="overflow-hidden rounded-2xl border">
              <div className="h-16" style={{ background: `var(--${s})` }} />
              <div className="px-3 py-2 font-mono text-xs text-muted-foreground">--{s}</div>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-2xl font-semibold">Tipografía</h2>
        <p className="text-6xl font-semibold tracking-tighter">Tus datos, en un solo lugar.</p>
        <p className="text-lg text-muted-foreground">Geist para la interfaz. Geist Mono para cifras:</p>
        <p className="font-mono text-4xl tabular">62 ms · 48 lpm · 7 h 42 min</p>
      </section>

      <section className="space-y-4">
        <h2 className="text-2xl font-semibold">Componentes</h2>
        <div className="flex flex-wrap items-center gap-3">
          <Button>Crear cuenta</Button>
          <Button variant="outline">Entrar</Button>
          <Button variant="secondary">Secundario</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="destructive">Eliminar</Button>
          <Badge>Conectado</Badge>
          <Badge variant="outline">Pendiente</Badge>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Tarjeta</CardTitle>
              <CardDescription>Bordes de 1 px, radios 16–24 px.</CardDescription>
            </CardHeader>
            <CardContent>
              <Input placeholder="tu@email.com" />
            </CardContent>
          </Card>
          <CursorGlow className="p-6">
            <p className="font-medium">Cursor glow</p>
            <p className="text-sm text-muted-foreground">Pasa el ratón por encima (solo desktop).</p>
          </CursorGlow>
        </div>
      </section>

      <section className="space-y-6">
        <h2 className="text-2xl font-semibold">Visuales animados</h2>
        <div className="grid gap-6 md:grid-cols-2">
          <Showcase name="PulseOrb"><PulseOrb className="mx-auto max-w-sm" /></Showcase>
          <Showcase name="DeviceConstellation"><DeviceConstellation className="mx-auto max-w-sm" /></Showcase>
          <Showcase name="SyncFlow" wide><SyncFlow /></Showcase>
          <Showcase name="SignalWaves" wide><SignalWaves className="h-40" /></Showcase>
          <Showcase name="BiowDevice (activo)"><BiowDevice active className="mx-auto max-w-[200px]" /></Showcase>
          <Showcase name="BiowDevice"><BiowDevice className="mx-auto max-w-[200px]" /></Showcase>
          <Showcase name="SleepArc · HeartLine · StepRings">
            <div className="grid grid-cols-3 items-center gap-6">
              <SleepArc />
              <HeartLine />
              <StepRings className="mx-auto max-w-[110px]" />
            </div>
          </Showcase>
          <Showcase name="SuccessCheck"><div className="flex justify-center"><SuccessCheck /></div></Showcase>
        </div>
      </section>
    </main>
  );
}

function Showcase({ name, children, wide }: { name: string; children: React.ReactNode; wide?: boolean }) {
  return (
    <div className={`rounded-3xl border bg-card p-6 ${wide ? "md:col-span-2" : ""}`}>
      <p className="mb-4 font-mono text-xs text-muted-foreground">{name}</p>
      {children}
    </div>
  );
}
