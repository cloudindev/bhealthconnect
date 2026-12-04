"use client";

import { useActionState, useEffect, useRef } from "react";
import { Field, SubmitButton } from "@/components/auth/form-bits";
import { Input } from "@/components/ui/input";
import { saveProfileStep, type StepState } from "@/app/app/onboarding/actions";
import { cn } from "@/lib/utils";
import { useOnboardingFigure } from "./frame";

const FIGURES = [
  ["female", "Mujer"],
  ["male", "Hombre"],
  ["", "Prefiero no decirlo"],
] as const;

export function ProfileStep({ defaults, zones, fresh }: { defaults: { fullName: string; timeZone: string; locale: string }; zones: string[]; fresh: boolean }) {
  const [state, action] = useActionState<StepState, FormData>(saveProfileStep, {});
  const { figure, setFigure } = useOnboardingFigure();
  const tz = useRef<HTMLSelectElement>(null);
  const fe = state.fieldErrors ?? {};

  // Primera vez: proponemos la zona horaria del navegador
  useEffect(() => {
    if (!fresh || !tz.current) return;
    const browser = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (browser && zones.includes(browser)) tz.current.value = browser;
  }, [fresh, zones]);

  return (
    <form action={action} className="space-y-6">
      <Field id="fullName" label="¿Cómo te llamas?" error={fe.fullName}>
        <Input id="fullName" name="fullName" defaultValue={defaults.fullName} autoComplete="name" placeholder="Tu nombre" className="h-12 text-base" required autoFocus />
      </Field>

      <fieldset>
        <legend className="mb-2 text-sm font-medium">Figura de tu panel</legend>
        <input type="hidden" name="bodyFigure" value={figure ?? ""} />
        <div role="radiogroup" aria-label="Figura de tu panel" className="grid grid-cols-3 gap-2">
          {FIGURES.map(([v, label]) => {
            const on = (figure ?? "") === v;
            return (
              <button
                key={label}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => setFigure(v || null)}
                className={cn(
                  "rounded-xl border px-3 py-3 text-sm transition-colors",
                  on ? "border-brand/60 bg-brand/10 text-foreground" : "bg-card/60 text-muted-foreground hover:border-foreground/20 hover:text-foreground",
                )}
              >
                {label}
              </button>
            );
          })}
        </div>
        <p className="mt-2 text-xs text-muted-foreground">Solo cambia la silueta del holograma. Tus wearables no nos dicen tu sexo.</p>
      </fieldset>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field id="timeZone" label="Zona horaria" error={fe.timeZone} hint="Para que tus días y noches cuadren.">
          <select ref={tz} id="timeZone" name="timeZone" defaultValue={defaults.timeZone} className="h-11 w-full rounded-md border bg-input/30 px-3 text-sm">
            {zones.map((z) => (
              <option key={z} value={z}>
                {z.replace(/_/g, " ")}
              </option>
            ))}
          </select>
        </Field>
        <Field id="locale" label="Idioma" error={fe.locale}>
          <select id="locale" name="locale" defaultValue={defaults.locale} className="h-11 w-full rounded-md border bg-input/30 px-3 text-sm">
            <option value="es">Español</option>
            <option value="en">English</option>
          </select>
        </Field>
      </div>
      <SubmitButton className="h-12 rounded-full">Continuar</SubmitButton>
    </form>
  );
}
