import type { Metadata } from "next";
import Link from "next/link";
import { Download } from "lucide-react";
import { ChartCard } from "@/components/dashboard/blocks";
import { ConsentToggle, DeleteAccount } from "@/components/privacy/privacy-controls";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/auth/guards";
import { CONSENT_SCOPES, currentConsent, getConsents, SCOPE_KEYS } from "@/lib/consent";
import { LEGAL } from "@/lib/legal";

export const metadata: Metadata = { title: "Privacidad" };
const dt = new Intl.DateTimeFormat("es-ES", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });

export default async function PrivacyPage() {
  const profile = await requireUser();
  const consents = await getConsents(profile.id);
  const current = currentConsent(consents);
  return (
    <div className="space-y-6">
      <div className="pt-2">
        <h1 className="text-3xl font-semibold">Privacidad</h1>
        <p className="mt-2 max-w-2xl text-muted-foreground">
          Tus datos de salud son tuyos. Decide qué hacemos con ellos, llévatelos o bórralos cuando quieras. Más detalle en la{" "}
          <Link href="/legal/privacidad" className="text-brand hover:underline">
            política de privacidad
          </Link>
          .
        </p>
      </div>

      <ChartCard title="Consentimientos" subtitle={current ? `Versión ${current.version} · aceptada el ${dt.format(current.acceptedAt)}` : "Aún no has dado tu consentimiento"}>
        <div className="space-y-3">
          {SCOPE_KEYS.map((k) => (
            <ConsentToggle key={k} scope={k} label={CONSENT_SCOPES[k].label} description={CONSENT_SCOPES[k].description} enabled={current?.scopes.includes(k) ?? false} required={CONSENT_SCOPES[k].required} />
          ))}
        </div>
        {consents.length > 1 && (
          <details className="mt-4 text-sm">
            <summary className="cursor-pointer text-xs text-muted-foreground hover:text-foreground">Historial ({consents.length})</summary>
            <ul className="mt-2 space-y-1 text-xs text-muted-foreground">
              {consents.map((c) => (
                <li key={c.id}>
                  {dt.format(c.acceptedAt)} · v{c.version} · {c.scopes.length ? c.scopes.map((s) => CONSENT_SCOPES[s as keyof typeof CONSENT_SCOPES]?.label ?? s).join(", ") : "ninguno"}
                  {c.withdrawnAt && ` · sustituido el ${dt.format(c.withdrawnAt)}`}
                </li>
              ))}
            </ul>
          </details>
        )}
      </ChartCard>

      <ChartCard title="Descargar mis datos" subtitle="Un ZIP con tu perfil, consentimientos, conexiones, biow, métricas (JSON y CSV), eventos y todos los datos en bruto recibidos.">
        <Button asChild variant="outline" className="rounded-full">
          <a href="/app/privacidad/exportar" download>
            <Download className="size-4" /> Descargar ZIP
          </a>
        </Button>
      </ChartCard>

      <ChartCard title="Eliminar la cuenta" subtitle="Revoca el acceso en ROOK, borra tus datos y archivos y cierra la sesión. Guardamos solo un registro técnico de la operación." className="border-danger/30">
        <DeleteAccount />
        <p className="mt-3 text-xs text-muted-foreground">¿Dudas? Escríbenos a {LEGAL.supportEmail}.</p>
      </ChartCard>
    </div>
  );
}
