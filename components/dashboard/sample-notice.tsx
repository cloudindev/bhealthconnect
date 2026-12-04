import Link from "next/link";
import { FlaskConical } from "lucide-react";

const HINT: Record<string, string> = {
  "Apple Health": "En el iPhone, ve a Ajustes → Salud → Acceso a datos y dispositivos → ROOK y activa todas las categorías.",
  "Health Connect": "En el móvil, abre Health Connect → Permisos de apps → ROOK y permite todas las categorías.",
};

/** Aviso fijo cuando un apartado muestra datos de ejemplo (nunca se guardan). */
export function SampleNotice({ text, source }: { text: string; source: string | null }) {
  return (
    <div role="status" className="mb-6 flex gap-3 rounded-2xl border border-warn/30 bg-warn/10 px-4 py-3 text-sm">
      <FlaskConical className="mt-0.5 size-4 shrink-0 text-warn" aria-hidden />
      <div className="space-y-1">
        <p>
          <strong className="font-medium">Datos de ejemplo en {text}.</strong> {source ? `${source} aún no ha enviado` : "Tus dispositivos aún no han enviado"} estos datos, así que te
          mostramos una simulación para que veas cómo será. Se sustituirá sola cuando lleguen tus datos reales.
        </p>
        <p className="text-muted-foreground">
          {(source && HINT[source]) ?? "Comprueba que tu dispositivo registra estos datos y que está sincronizado."}{" "}
          <Link href="/app/dispositivos" className="text-brand hover:underline">
            Ver mis dispositivos
          </Link>
        </p>
      </div>
    </div>
  );
}
