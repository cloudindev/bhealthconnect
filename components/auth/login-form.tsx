"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { Input } from "@/components/ui/input";
import { googleAction, magicLinkAction, signInAction, type AuthState } from "@/lib/auth/actions";
import { cn } from "@/lib/utils";
import { Divider, Field, FormMessage, GoogleButton, PasswordInput, SubmitButton } from "./form-bits";

export function LoginForm({ next, initialError }: { next?: string; initialError?: string }) {
  const [mode, setMode] = useState<"password" | "magic">("password");
  const [pwState, pwAction] = useActionState<AuthState, FormData>(signInAction, {});
  const [mlState, mlAction] = useActionState<AuthState, FormData>(magicLinkAction, {});
  const fe = pwState.fieldErrors ?? {};

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 rounded-full border p-1 text-sm" role="tablist" aria-label="Método de acceso">
        {(["password", "magic"] as const).map((m) => (
          <button
            key={m}
            role="tab"
            type="button"
            aria-selected={mode === m}
            onClick={() => setMode(m)}
            className={cn("rounded-full py-2 transition-colors", mode === m ? "bg-surface-2 text-foreground" : "text-muted-foreground hover:text-foreground")}
          >
            {m === "password" ? "Contraseña" : "Enlace mágico"}
          </button>
        ))}
      </div>

      <FormMessage error={initialError} />

      {mode === "password" ? (
        <form action={pwAction} className="space-y-5" noValidate>
          <input type="hidden" name="next" value={next ?? ""} />
          <Field id="email" label="Email" error={fe.email}>
            <Input id="email" name="email" type="email" autoComplete="email" required className="h-11" aria-invalid={!!fe.email} />
          </Field>
          <Field
            id="password"
            label="Contraseña"
            error={fe.password}
            aside={
              <Link href="/recuperar" className="text-xs text-muted-foreground hover:text-foreground">
                ¿La has olvidado?
              </Link>
            }
          >
            <PasswordInput id="password" name="password" autoComplete="current-password" invalid={!!fe.password} />
          </Field>
          <FormMessage error={pwState.error} />
          <SubmitButton>Entrar</SubmitButton>
        </form>
      ) : (
        <form action={mlAction} className="space-y-5" noValidate>
          <input type="hidden" name="next" value={next ?? ""} />
          <Field id="ml-email" label="Email" error={mlState.fieldErrors?.email} hint="Te enviaremos un enlace para entrar sin contraseña.">
            <Input id="ml-email" name="email" type="email" autoComplete="email" required className="h-11" />
          </Field>
          <FormMessage error={mlState.error} message={mlState.message} />
          <SubmitButton>Enviarme el enlace</SubmitButton>
        </form>
      )}

      {process.env.NEXT_PUBLIC_AUTH_GOOGLE === "true" && (
        <>
          <Divider />
          <GoogleButton action={googleAction} next={next} />
        </>
      )}
    </div>
  );
}
