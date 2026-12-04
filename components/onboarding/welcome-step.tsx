import Link from "next/link";
import { ArrowRight, Clock, HeartPulse, ShieldCheck, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StepHeading } from "./frame";

const POINTS = [
  { Icon: HeartPulse, title: "Todo tu bienestar en un panel", text: "Sueño, corazón, actividad y cuerpo de todos tus wearables, combinados." },
  { Icon: Sparkles, title: "Tendencias que se entienden", text: "Cada dato frente a tu propia línea base, sin jerga." },
  { Icon: ShieldCheck, title: "Tus datos, bajo tu control", text: "Tú decides qué compartes. Descárgalos o bórralos cuando quieras." },
];

/** Paso 0: bienvenida, qué vas a conseguir antes de pedirte nada. */
export function WelcomeStep({ name }: { name: string }) {
  return (
    <div>
      <StepHeading
        eyebrow="Bienvenida"
        title={name ? `Hola, ${name}. Vamos a preparar tu panel.` : "Vamos a preparar tu panel."}
        subtitle="Cuatro pasos rápidos: tu perfil, tu consentimiento, tus wearables y tu biow."
      />
      <ul className="grid gap-3">
        {POINTS.map(({ Icon, title, text }) => (
          <li key={title} className="flex gap-4 rounded-2xl border bg-card/60 p-4">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand/10 text-brand">
              <Icon className="size-5" aria-hidden />
            </span>
            <span>
              <span className="block font-medium">{title}</span>
              <span className="mt-0.5 block text-sm text-muted-foreground">{text}</span>
            </span>
          </li>
        ))}
      </ul>
      <div className="mt-10 flex flex-wrap items-center gap-4">
        <Button asChild size="lg" className="h-12 rounded-full px-7">
          <Link href="/app/onboarding?step=1">
            Empezar <ArrowRight className="size-4" />
          </Link>
        </Button>
        <span className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <Clock className="size-4" aria-hidden /> Unos 2 minutos
        </span>
      </div>
    </div>
  );
}
