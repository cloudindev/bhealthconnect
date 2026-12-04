import type { Metadata } from "next";
import Link from "next/link";
import { Database, EyeOff, FileDown, KeyRound, Lock, ServerCog, ShieldCheck, Trash2 } from "lucide-react";
import { Reveal } from "@/components/visuals";

export const metadata: Metadata = {
  title: "Privacidad y seguridad",
  description: "Cómo protegemos tus datos de salud: alojamiento en la UE, cifrado, consentimiento granular, exportación y borrado.",
};

const ITEMS = [
  { Icon: Database, t: "Alojado en la UE", d: "Base de datos en Irlanda (eu-west-1) y funciones en Frankfurt. Tus datos no salen de la UE." },
  { Icon: Lock, t: "Cifrado de extremo a extremo del transporte", d: "TLS en todas las conexiones, cifrado en reposo y AES-256-GCM a nivel de campo para lo más sensible." },
  { Icon: EyeOff, t: "Minimización", d: "A nuestro proveedor de integración (ROOK) solo le llega un identificador opaco: ni tu nombre ni tu email." },
  { Icon: ShieldCheck, t: "Consentimiento granular", d: "Tres casillas separadas y sin marcar. Puedes retirar cada una cuando quieras." },
  { Icon: KeyRound, t: "Aislamiento por usuario", d: "Row Level Security en la base de datos, además de comprobaciones de permisos en cada acción del servidor." },
  { Icon: ServerCog, t: "Webhooks firmados", d: "Cada envío de datos se verifica con HMAC-SHA256 antes de aceptarlo." },
  { Icon: FileDown, t: "Exporta tus datos", d: "Descarga un ZIP con todos tus datos en JSON y CSV desde tu panel." },
  { Icon: Trash2, t: "Borrado en un clic", d: "Eliminar la cuenta revoca el acceso a tus dispositivos y borra tus datos y archivos." },
];

export default function PrivacySecurityPage() {
  return (
    <div className="container-site py-20">
      <Reveal className="max-w-2xl">
        <p className="mb-3 font-mono text-xs uppercase tracking-[0.18em] text-brand">Privacidad y seguridad</p>
        <h1 className="text-4xl font-semibold sm:text-6xl">Diseñado para datos que importan.</h1>
        <p className="mt-5 text-lg text-muted-foreground">
          Los datos de salud son una categoría especial según el RGPD. Los tratamos como tal, desde la arquitectura hasta la interfaz.
        </p>
      </Reveal>
      <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {ITEMS.map(({ Icon, t, d }, i) => (
          <Reveal key={t} delay={(i % 4) * 0.05} className="rounded-3xl border bg-card p-6">
            <Icon className="size-5 text-brand" aria-hidden />
            <h2 className="mt-5 font-medium">{t}</h2>
            <p className="mt-2 text-sm text-muted-foreground">{d}</p>
          </Reveal>
        ))}
      </div>
      <p className="mt-12 text-sm text-muted-foreground">
        Detalle legal en la <Link href="/legal/privacidad" className="text-brand hover:underline">política de privacidad</Link>.
      </p>
    </div>
  );
}
