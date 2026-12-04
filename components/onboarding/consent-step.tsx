"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { SubmitButton } from "@/components/auth/form-bits";
import { BarChart3, HeartPulse, Mail } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { saveConsentStep, type StepState } from "@/app/app/onboarding/actions";
import { CONSENT_SCOPES, SCOPE_KEYS, type ConsentScope } from "@/lib/consent/scopes";
import { cn } from "@/lib/utils";

const ICONS: Record<ConsentScope, typeof Mail> = { wearable_data: HeartPulse, research_anonymized: BarChart3, marketing: Mail };

/** Consentimiento RGPD art. 9: casillas separadas y no premarcadas. */
export function ConsentStep({ version, initial = [], returnTo, submitLabel }: { version: string; initial?: string[]; returnTo?: string; submitLabel?: string }) {
  const [state, action] = useActionState<StepState, FormData>(saveConsentStep, {});
  const [checked, setChecked] = useState<Record<string, boolean>>(Object.fromEntries(initial.map((s) => [s, true])));
  const wearable = !!checked.wearable_data;

  return (
    <form action={action} className="space-y-4">
      {returnTo && <input type="hidden" name="returnTo" value={returnTo} />}
      {SCOPE_KEYS.map((key: ConsentScope) => {
        const s = CONSENT_SCOPES[key];
        const Icon = ICONS[key];
        return (
          <label
            key={key}
            className={cn("flex cursor-pointer items-start gap-4 rounded-2xl border bg-card/70 p-5 transition-colors hover:border-foreground/20", checked[key] && "border-brand/50 bg-brand/5")}
          >
            <span className={cn("grid size-10 shrink-0 place-items-center rounded-xl transition-colors", checked[key] ? "bg-brand/15 text-brand" : "bg-surface-2 text-muted-foreground")} aria-hidden>
              <Icon className="size-5" />
            </span>
            <Checkbox
              name="scope"
              value={key}
              checked={!!checked[key]}
              onCheckedChange={(v) => setChecked((c) => ({ ...c, [key]: v === true }))}
              className="order-last mt-1"
            />
            <span className="flex-1">
              <span className="flex flex-wrap items-center gap-2 font-medium">
                {s.label}
                <span className={cn("rounded-full px-2 py-0.5 text-[10px] uppercase tracking-wider", s.required ? "bg-brand/10 text-brand" : "bg-surface-2 text-muted-foreground")}>
                  {s.required ? "Necesario para conectar" : "Opcional"}
                </span>
              </span>
              <span className="mt-1 block text-sm text-muted-foreground">{s.description}</span>
            </span>
          </label>
        );
      })}
      <p className="text-xs text-muted-foreground">
        Versión {version}. Puedes consultar o retirar tus consentimientos en cualquier momento desde Privacidad. Más información en la{" "}
        <Link href="/legal/privacidad" target="_blank" className="underline underline-offset-4">
          política de privacidad
        </Link>
        .
      </p>
      {state.error && <p className="text-sm text-danger">{state.error}</p>}
      <SubmitButton className="h-12">{submitLabel ?? (wearable ? "Aceptar y continuar" : "Continuar sin conectar wearables")}</SubmitButton>
    </form>
  );
}
