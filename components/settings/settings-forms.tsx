"use client";

import { useActionState, useEffect } from "react";
import { toast } from "sonner";
import Link from "next/link";
import { Field, FormMessage, SubmitButton } from "@/components/auth/form-bits";
import { Input } from "@/components/ui/input";
import { saveNotificationPrefs, saveProfileSettings, saveSourcePreferences, type SettingsState } from "@/app/app/(main)/ajustes/actions";

function useToast(state: SettingsState) {
  useEffect(() => {
    if (state.ok && state.message) toast.success(state.message);
  }, [state]);
}

const select = "h-11 w-full rounded-md border bg-input/30 px-3 text-sm";

export function ProfileSettings({ defaults, zones }: { defaults: { fullName: string; timeZone: string; locale: string; bodyFigure: string }; zones: string[] }) {
  const [state, action] = useActionState(saveProfileSettings, {});
  useToast(state);
  const fe = state.fieldErrors ?? {};
  return (
    <form action={action} className="grid gap-5 sm:grid-cols-2">
      <div className="sm:col-span-2">
        <Field id="fullName" label="Nombre" error={fe.fullName}>
          <Input id="fullName" name="fullName" defaultValue={defaults.fullName} autoComplete="name" className="h-11" required />
        </Field>
      </div>
      <Field id="timeZone" label="Zona horaria" error={fe.timeZone} hint="Define dónde empieza y acaba cada día de tus datos.">
        <select id="timeZone" name="timeZone" defaultValue={defaults.timeZone} className={select}>
          {zones.map((z) => (
            <option key={z} value={z}>
              {z.replace(/_/g, " ")}
            </option>
          ))}
        </select>
      </Field>
      <Field id="locale" label="Idioma" error={fe.locale}>
        <select id="locale" name="locale" defaultValue={defaults.locale} className={select}>
          <option value="es">Español</option>
          <option value="en">English</option>
        </select>
      </Field>
      <Field id="bodyFigure" label="Figura del panel" error={fe.bodyFigure} hint="Solo cambia la silueta del holograma de Inicio.">
        <select id="bodyFigure" name="bodyFigure" defaultValue={defaults.bodyFigure} className={select}>
          <option value="">Sin especificar</option>
          <option value="female">Mujer</option>
          <option value="male">Hombre</option>
        </select>
      </Field>
      <FormMessage error={state.error} />
      <div className="sm:col-span-2">
        <SubmitButton className="sm:w-auto sm:px-8">Guardar perfil</SubmitButton>
      </div>
    </form>
  );
}

export function SourceSettings({ metrics, sources, current, primary }: { metrics: Array<{ key: string; label: string }>; sources: string[]; current: Record<string, string>; primary: string | null }) {
  const [state, action] = useActionState(saveSourcePreferences, {});
  useToast(state);
  if (sources.length < 2)
    return <p className="text-sm text-muted-foreground">Cuando tengas datos de más de un wearable podrás elegir cuál usar para cada métrica.</p>;
  return (
    <form action={action} className="space-y-5">
      <p className="text-sm text-muted-foreground">
        En la vista combinada usamos, para cada métrica: tu preferencia de aquí; si no hay, tu wearable principal{primary ? ` (${primary})` : ""}; y si no, el orden recomendado.
      </p>
      <div className="grid gap-4 sm:grid-cols-2">
        {metrics.map((m) => (
          <Field key={m.key} id={`pref-${m.key}`} label={m.label}>
            <select id={`pref-${m.key}`} name={m.key} defaultValue={current[m.key] ?? ""} className={select}>
              <option value="">Automática</option>
              {sources.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </Field>
        ))}
      </div>
      <SubmitButton className="sm:w-auto sm:px-8">Guardar preferencias</SubmitButton>
    </form>
  );
}

export function NotificationSettings({ prefs, marketing }: { prefs: { weeklySummary: boolean; reconnect: boolean; reminders: boolean }; marketing: boolean }) {
  const [state, action] = useActionState(saveNotificationPrefs, {});
  useToast(state);
  const items = [
    { name: "weeklySummary", label: "Resumen semanal", desc: marketing ? "Cada lunes, tu semana frente a la anterior." : "Requiere el consentimiento de comunicaciones.", disabled: !marketing },
    { name: "reconnect", label: "Avisos de reconexión", desc: "Si un dispositivo deja de enviar datos o pierde permisos." },
    { name: "reminders", label: "Recordatorios", desc: "Si aún no has conectado ningún wearable." },
  ] as const;
  return (
    <form action={action} className="space-y-4">
      {items.map((i) => (
        <label key={i.name} className="flex items-start gap-3 rounded-2xl border p-4">
          <input type="checkbox" name={i.name} defaultChecked={prefs[i.name]} disabled={"disabled" in i && i.disabled} className="mt-1 size-4 accent-[var(--brand)]" />
          <span>
            <span className="block text-sm font-medium">{i.label}</span>
            <span className="block text-xs text-muted-foreground">
              {i.desc}{" "}
              {"disabled" in i && i.disabled && (
                <Link href="/app/privacidad" className="text-brand hover:underline">
                  Gestionar consentimiento
                </Link>
              )}
            </span>
          </span>
        </label>
      ))}
      <SubmitButton className="sm:w-auto sm:px-8">Guardar notificaciones</SubmitButton>
    </form>
  );
}
