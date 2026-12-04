import { FlaskConical } from "lucide-react";

/** Aviso fijo cuando un apartado muestra datos de ejemplo (nunca se guardan). */
export function SampleNotice({ text, source }: { text: string; source: string | null }) {
  return (
    <div role="status" className="mb-6 flex gap-3 rounded-2xl border border-warn/30 bg-warn/10 px-4 py-3 text-sm">
      <FlaskConical className="mt-0.5 size-4 shrink-0 text-warn" aria-hidden />
      <p>
        <strong className="font-medium">Datos de ejemplo en {text}.</strong> {source ? `${source} aún no ha enviado` : "Tus dispositivos aún no han enviado"} estos datos, así que te
        mostramos una simulación.
      </p>
    </div>
  );
}
