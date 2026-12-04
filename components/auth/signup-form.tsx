"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { googleAction, signUpAction, type AuthState } from "@/lib/auth/actions";
import { Divider, Field, FormMessage, GoogleButton, PasswordInput, SubmitButton } from "./form-bits";

export function SignupForm({ next }: { next?: string }) {
  const [state, action] = useActionState<AuthState, FormData>(signUpAction, {});
  const fe = state.fieldErrors ?? {};
  return (
    <div className="space-y-6">
      <form action={action} className="space-y-5" noValidate>
        <input type="hidden" name="next" value={next ?? ""} />
        <Field id="fullName" label="Nombre" error={fe.fullName}>
          <Input id="fullName" name="fullName" autoComplete="name" required className="h-11" aria-invalid={!!fe.fullName} />
        </Field>
        <Field id="email" label="Email" error={fe.email}>
          <Input id="email" name="email" type="email" autoComplete="email" required className="h-11" aria-invalid={!!fe.email} />
        </Field>
        <Field id="password" label="Contraseña" error={fe.password} hint="Mínimo 8 caracteres, con letras y números.">
          <PasswordInput id="password" name="password" autoComplete="new-password" invalid={!!fe.password} />
        </Field>
        <div className="space-y-2">
          <label className="flex items-start gap-3 text-sm text-muted-foreground">
            <Checkbox name="terms" className="mt-0.5" aria-invalid={!!fe.terms} />
            <span>
              Acepto los <Link href="/legal/terminos" className="text-foreground underline-offset-4 hover:underline" target="_blank">términos</Link> y he leído la{" "}
              <Link href="/legal/privacidad" className="text-foreground underline-offset-4 hover:underline" target="_blank">política de privacidad</Link>.
            </span>
          </label>
          {fe.terms && <p className="text-xs text-danger">{fe.terms}</p>}
        </div>
        <FormMessage error={state.error} />
        <SubmitButton>Crear cuenta</SubmitButton>
      </form>
      {process.env.NEXT_PUBLIC_AUTH_GOOGLE === "true" && (
        <>
          <Divider />
          <GoogleButton action={googleAction} next={next ?? "/app/onboarding"} />
        </>
      )}
    </div>
  );
}
