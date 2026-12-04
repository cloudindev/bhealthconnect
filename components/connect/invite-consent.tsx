"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { SubmitButton } from "@/components/auth/form-bits";
import { Checkbox } from "@/components/ui/checkbox";
import { inviteConsentAction } from "@/app/connect/actions";
import { CONSENT_SCOPES, SCOPE_KEYS } from "@/lib/consent/scopes";
import { cn } from "@/lib/utils";

export function InviteConsent({ token, version }: { token: string; version: string }) {
  const [state, action] = useActionState<{ error?: string }, FormData>(inviteConsentAction, {});
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="token" value={token} />
      {SCOPE_KEYS.map((key) => (
        <label key={key} className={cn("flex cursor-pointer gap-4 rounded-2xl border bg-card p-4", checked[key] && "border-brand/50 bg-brand/5")}>
          <Checkbox name="scope" value={key} checked={!!checked[key]} onCheckedChange={(v) => setChecked((c) => ({ ...c, [key]: v === true }))} className="mt-0.5" />
          <span>
            <span className="block text-sm font-medium">
              {CONSENT_SCOPES[key].label}
              {!CONSENT_SCOPES[key].required && <span className="ml-2 text-xs font-normal text-muted-foreground">(opcional)</span>}
            </span>
            <span className="mt-1 block text-xs text-muted-foreground">{CONSENT_SCOPES[key].description}</span>
          </span>
        </label>
      ))}
      <p className="text-xs text-muted-foreground">
        Versión {version}.{" "}
        <Link href="/legal/privacidad" target="_blank" className="underline underline-offset-4">
          Política de privacidad
        </Link>
      </p>
      {state.error && <p className="text-sm text-danger" role="alert">{state.error}</p>}
      <SubmitButton>Aceptar y continuar</SubmitButton>
    </form>
  );
}
