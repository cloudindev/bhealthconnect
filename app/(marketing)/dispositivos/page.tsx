import type { Metadata } from "next";
import Link from "next/link";
import { getLocale } from "next-intl/server";
import { Globe, Smartphone } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Reveal } from "@/components/visuals";
import { DeviceGlyph } from "@/components/connect/device-glyph";
import { DEVICES } from "@/lib/devices";

export const metadata: Metadata = {
  title: "Dispositivos compatibles",
  description: "Garmin, Oura, Fitbit, Polar, Withings, Apple Health, Google Health, Health Connect y más: cómo se conectan y qué datos aportan.",
};

const PILLAR = { sleep: "Sueño", physical: "Actividad", body: "Cuerpo" } as const;

export default async function DevicesPage() {
  const locale = (await getLocale()) === "en" ? "en" : "es";
  return (
    <div className="container-site py-20">
      <Reveal className="max-w-2xl">
        <p className="mb-3 font-mono text-xs uppercase tracking-[0.18em] text-brand">Dispositivos</p>
        <h1 className="text-4xl font-semibold sm:text-6xl">Conecta lo que ya llevas puesto.</h1>
        <p className="mt-5 text-lg text-muted-foreground">
          Las marcas con API se autorizan desde el navegador. Apple Health y Health Connect se conectan con la app gratuita de ROOK,
          nuestro proveedor de integración. Puedes conectar varios dispositivos a la misma cuenta.
        </p>
      </Reveal>

      <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {DEVICES.map((d, i) => (
          <Reveal key={d.id} delay={(i % 3) * 0.06} className="flex flex-col rounded-3xl border bg-card p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <DeviceGlyph kind={d.kind} source={d.dataSource} className="size-10" />
                <h2 className="text-lg font-medium">{d.name}</h2>
              </div>
              {d.flag && <Badge variant="outline">Próximamente</Badge>}
            </div>
            <p className="mt-4 flex-1 text-sm text-muted-foreground">{d.provides[locale]}</p>
            <div className="mt-6 flex flex-wrap items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-muted-foreground">
                {d.method === "api" ? <Globe className="size-3.5" /> : <Smartphone className="size-3.5" />}
                {d.method === "api" ? "Desde el navegador" : "Con la app ROOK"}
              </span>
              {d.pillars.map((p) => (
                <span key={p} className="rounded-full bg-surface-2 px-2.5 py-1 text-muted-foreground">
                  {PILLAR[p]}
                </span>
              ))}
            </div>
          </Reveal>
        ))}
      </div>

      <div className="mt-16 flex flex-col items-start gap-4 rounded-3xl border bg-brand-gradient p-8 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-lg">¿Listo? Conectar tu primer dispositivo lleva menos de un minuto.</p>
        <Button asChild className="rounded-full">
          <Link href="/registro">Crear cuenta</Link>
        </Button>
      </div>
    </div>
  );
}
