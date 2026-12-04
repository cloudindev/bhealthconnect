"use client";

import { useActionState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { SuccessCheck } from "@/components/visuals";
import { sendSupportMessage, type SupportState } from "./actions";

const TOPICS = ["Conexión", "Cuenta", "Dispositivo biow", "Privacidad", "Otro"];

export function SupportForm() {
  const [state, action, pending] = useActionState<SupportState, FormData>(sendSupportMessage, { ok: false });

  if (state.ok) {
    return (
      <div className="flex flex-col items-center rounded-3xl border bg-card p-10 text-center" role="status">
        <SuccessCheck />
        <p className="mt-6 text-lg font-medium">Mensaje enviado</p>
        <p className="mt-1 text-muted-foreground">Te responderemos por email lo antes posible.</p>
      </div>
    );
  }

  const fe = state.fieldErrors ?? {};
  return (
    <form action={action} className="space-y-5 rounded-3xl border bg-card p-7" noValidate>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field id="name" label="Nombre" error={fe.name}>
          <Input id="name" name="name" autoComplete="name" required aria-invalid={!!fe.name} />
        </Field>
        <Field id="email" label="Email" error={fe.email}>
          <Input id="email" name="email" type="email" autoComplete="email" required aria-invalid={!!fe.email} />
        </Field>
      </div>
      <Field id="topic" label="Tema" error={fe.topic}>
        <select id="topic" name="topic" className="h-9 w-full rounded-md border bg-input/30 px-3 text-sm" defaultValue="Conexión">
          {TOPICS.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      </Field>
      <Field id="message" label="Mensaje" error={fe.message}>
        <Textarea id="message" name="message" rows={5} required aria-invalid={!!fe.message} />
      </Field>
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      {state.error && <p className="text-sm text-danger" role="alert">{state.error}</p>}
      <Button type="submit" disabled={pending} className="rounded-full">
        {pending && <Loader2 className="size-4 animate-spin" />} Enviar mensaje
      </Button>
    </form>
  );
}

function Field({ id, label, error, children }: { id: string; label: string; error?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {error && <p className="text-xs text-danger">{error}</p>}
    </div>
  );
}
