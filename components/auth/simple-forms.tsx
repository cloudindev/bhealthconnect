"use client";

import { useActionState } from "react";
import { Input } from "@/components/ui/input";
import { recoverAction, resendVerificationAction, updatePasswordAction, type AuthState } from "@/lib/auth/actions";
import { Field, FormMessage, PasswordInput, SubmitButton } from "./form-bits";

export function RecoverForm() {
  const [state, action] = useActionState<AuthState, FormData>(recoverAction, {});
  if (state.ok) return <FormMessage message={state.message} />;
  return (
    <form action={action} className="space-y-5" noValidate>
      <Field id="email" label="Email" error={state.fieldErrors?.email}>
        <Input id="email" name="email" type="email" autoComplete="email" required className="h-11" />
      </Field>
      <FormMessage error={state.error} />
      <SubmitButton>Enviar enlace</SubmitButton>
    </form>
  );
}

export function ResetPasswordForm() {
  const [state, action] = useActionState<AuthState, FormData>(updatePasswordAction, {});
  const fe = state.fieldErrors ?? {};
  return (
    <form action={action} className="space-y-5" noValidate>
      <Field id="password" label="Nueva contraseña" error={fe.password} hint="Mínimo 8 caracteres, con letras y números.">
        <PasswordInput id="password" name="password" autoComplete="new-password" invalid={!!fe.password} />
      </Field>
      <Field id="confirm" label="Repite la contraseña" error={fe.confirm}>
        <PasswordInput id="confirm" name="confirm" autoComplete="new-password" invalid={!!fe.confirm} />
      </Field>
      <FormMessage error={state.error} />
      <SubmitButton>Guardar contraseña</SubmitButton>
    </form>
  );
}

export function ResendVerificationForm({ email }: { email: string }) {
  const [state, action] = useActionState<AuthState, FormData>(resendVerificationAction, {});
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="email" value={email} />
      <FormMessage error={state.error} message={state.message} />
      {!state.ok && <SubmitButton variant="outline">Reenviar email</SubmitButton>}
    </form>
  );
}
