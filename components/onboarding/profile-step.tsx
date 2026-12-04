"use client";

import { useActionState } from "react";
import { Field, SubmitButton } from "@/components/auth/form-bits";
import { Input } from "@/components/ui/input";
import { saveProfileStep, type StepState } from "@/app/app/onboarding/actions";

export function ProfileStep({ defaults, zones }: { defaults: { fullName: string; timeZone: string; locale: string }; zones: string[] }) {
  const [state, action] = useActionState<StepState, FormData>(saveProfileStep, {});
  const fe = state.fieldErrors ?? {};
  return (
    <form action={action} className="space-y-5">
      <Field id="fullName" label="Nombre" error={fe.fullName}>
        <Input id="fullName" name="fullName" defaultValue={defaults.fullName} autoComplete="name" className="h-11" required />
      </Field>
      <Field id="timeZone" label="Zona horaria" error={fe.timeZone} hint="La usamos para que tus días y noches cuadren con tus datos.">
        <select id="timeZone" name="timeZone" defaultValue={defaults.timeZone} className="h-11 w-full rounded-md border bg-input/30 px-3 text-sm">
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
      <SubmitButton>Continuar</SubmitButton>
    </form>
  );
}
