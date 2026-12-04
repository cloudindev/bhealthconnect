"use client";

import { useActionState, useEffect, useId, useRef, useState } from "react";
import { FileUp, X } from "lucide-react";
import { Field, FormMessage, SubmitButton } from "@/components/auth/form-bits";
import { Input } from "@/components/ui/input";
import { linkBiowAction, updateBiowAction, type BiowFormState } from "@/app/app/biow/actions";
import { PROOF_MAX_BYTES, PROOF_MIME, validateProof } from "@/lib/biow/serial";

export type BiowDefaults = { id?: string; serial?: string; model?: string | null; nickname?: string | null; purchasedAt?: string | null; hasProof?: boolean };

/** Alta (con nº de serie) o edición (sin él) de un biow. Valida en cliente y en servidor. */
export function BiowForm({
  mode,
  intent = "devices",
  defaults = {},
  onDone,
  submitLabel,
}: {
  mode: "create" | "edit";
  intent?: "onboarding" | "devices";
  defaults?: BiowDefaults;
  onDone?: (message?: string) => void;
  submitLabel?: string;
}) {
  const [state, action] = useActionState<BiowFormState, FormData>(mode === "create" ? linkBiowAction : updateBiowAction, {});
  const uid = useId();
  const fileRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<{ name: string; error: string | null } | null>(null);
  const today = new Date().toISOString().slice(0, 10);

  useEffect(() => {
    if (state.ok) onDone?.(state.message);
  }, [state, onDone]);

  const fe = state.fieldErrors ?? {};
  return (
    <form action={action} className="space-y-5" noValidate>
      <input type="hidden" name="intent" value={intent} />
      {defaults.id && <input type="hidden" name="id" value={defaults.id} />}
      {mode === "create" ? (
        <Field id={`${uid}-serial`} label="Número de serie" error={fe.serial} hint="Lo encontrarás en la etiqueta de la base del dispositivo o en la caja.">
          <Input
            id={`${uid}-serial`}
            name="serial"
            required
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            defaultValue={defaults.serial}
            aria-invalid={Boolean(fe.serial)}
            aria-describedby={fe.serial ? `${uid}-serial-error` : undefined}
            className="h-11 font-mono uppercase tracking-wider"
            placeholder="BW12345678"
          />
        </Field>
      ) : (
        <p className="text-sm text-muted-foreground">
          Número de serie <span className="font-mono text-foreground">{defaults.serial}</span>
        </p>
      )}
      <div className="grid gap-5 sm:grid-cols-2">
        <Field id={`${uid}-model`} label="Modelo (opcional)" error={fe.model}>
          <Input id={`${uid}-model`} name="model" maxLength={60} defaultValue={defaults.model ?? ""} className="h-11" placeholder="biow" />
        </Field>
        <Field id={`${uid}-date`} label="Fecha de compra (opcional)" error={fe.purchasedAt}>
          <Input id={`${uid}-date`} name="purchasedAt" type="date" max={today} min="2015-01-01" defaultValue={defaults.purchasedAt ?? ""} className="h-11" />
        </Field>
      </div>
      <Field id={`${uid}-nick`} label="Nombre (opcional)" error={fe.nickname} hint="Para distinguirlo si tienes varios (p. ej. «Casa»).">
        <Input id={`${uid}-nick`} name="nickname" maxLength={60} defaultValue={defaults.nickname ?? ""} className="h-11" />
      </Field>
      <Field
        id={`${uid}-proof`}
        label={defaults.hasProof ? "Sustituir prueba de compra (opcional)" : "Prueba de compra (opcional)"}
        error={file?.error ?? undefined}
        hint={`Foto del ticket o factura (JPG, PNG, WEBP, HEIC o PDF, máx. ${PROOF_MAX_BYTES / 1024 / 1024} MB). Solo la verá el equipo de biow.`}
      >
        <label
          htmlFor={`${uid}-proof`}
          className="flex cursor-pointer items-center gap-3 rounded-xl border border-dashed bg-input/20 px-4 py-3 text-sm text-muted-foreground transition hover:border-brand/50 hover:text-foreground focus-within:ring-2 focus-within:ring-ring"
        >
          <FileUp className="size-4 shrink-0" aria-hidden />
          <span className="truncate">{file?.name ?? "Elegir archivo"}</span>
          {file && (
            <button
              type="button"
              aria-label="Quitar archivo"
              className="ml-auto rounded p-1 hover:bg-muted"
              onClick={(e) => {
                e.preventDefault();
                if (fileRef.current) fileRef.current.value = "";
                setFile(null);
              }}
            >
              <X className="size-4" />
            </button>
          )}
          <input
            ref={fileRef}
            id={`${uid}-proof`}
            name="proof"
            type="file"
            accept={PROOF_MIME.join(",")}
            className="sr-only"
            onChange={(e) => {
              const f = e.target.files?.[0];
              setFile(f ? { name: f.name, error: validateProof(f) } : null);
            }}
          />
        </label>
      </Field>
      <FormMessage error={state.error} />
      <SubmitButton className={intent === "onboarding" ? "" : "sm:w-auto sm:px-8"}>{submitLabel ?? (mode === "create" ? "Vincular biow" : "Guardar cambios")}</SubmitButton>
    </form>
  );
}
