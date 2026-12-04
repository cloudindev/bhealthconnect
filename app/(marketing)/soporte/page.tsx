import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Faq } from "@/components/marketing/faq";
import { Reveal } from "@/components/visuals";
import { SupportForm } from "./support-form";

export const metadata: Metadata = { title: "Soporte", description: "Preguntas frecuentes y contacto con el equipo de biow." };

export default async function SupportPage() {
  const t = await getTranslations("faq");
  const extra = [
    { q: "No veo datos después de conectar mi dispositivo", a: "Los primeros datos suelen llegar tras la siguiente sincronización de tu wearable con su app oficial (a menudo tras la primera noche). Abre la app de tu reloj o anillo para forzarla." },
    { q: "He cambiado de reloj, ¿qué hago?", a: "Ve a Dispositivos, desconecta el antiguo y conecta el nuevo. Tu histórico se mantiene." },
    { q: "La app ROOK me pide permisos de Salud", a: "Son necesarios para leer Apple Health o Health Connect. Puedes elegir qué tipos de datos compartes." },
  ];
  const items = [...[1, 2, 3, 4, 5, 6].map((i) => ({ q: t(`q${i}`), a: t(`a${i}`) })), ...extra];
  return (
    <div className="container-site grid gap-16 py-20 lg:grid-cols-12">
      <div className="lg:col-span-7">
        <Reveal>
          <p className="mb-3 font-mono text-xs uppercase tracking-[0.18em] text-brand">Soporte</p>
          <h1 className="text-4xl font-semibold sm:text-5xl">¿En qué podemos ayudarte?</h1>
        </Reveal>
        <div className="mt-10">
          <Faq items={items} />
        </div>
      </div>
      <div className="lg:col-span-5">
        <h2 className="mb-6 text-xl font-medium">Escríbenos</h2>
        <SupportForm />
      </div>
    </div>
  );
}
