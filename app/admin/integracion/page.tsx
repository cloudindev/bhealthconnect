import type { Metadata } from "next";
import Link from "next/link";
import { AdminAction } from "@/components/admin/admin-buttons";
import { PageHeader } from "@/components/admin/page-header";
import { Stat } from "@/components/admin/stat";
import { ChartCard } from "@/components/dashboard/blocks";
import { Badge } from "@/components/ui/badge";
import { requireAdmin } from "@/lib/auth/guards";
import { db } from "@/lib/db";
import { appUrl } from "@/lib/env";
import { rookConfig } from "@/lib/rook/config";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Integración" };
const dt = new Intl.DateTimeFormat("es-ES", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit", second: "2-digit" });
const REJECTED = ["missing_signature", "invalid_signature", "client_uuid_mismatch", "signing_key_missing"];

export default async function IntegrationPage() {
  await requireAdmin();
  const cfg = rookConfig();
  const since = new Date(Date.now() - 7 * 86_400_000);
  const webhookKinds = { in: ["data", "notification"] };
  const [total7, invalid7, errors7, recent, failing] = await Promise.all([
    db.rawPayload.count({ where: { kind: webhookKinds, receivedAt: { gte: since } } }),
    db.rawPayload.count({ where: { kind: webhookKinds, receivedAt: { gte: since }, error: { in: REJECTED } } }),
    db.rawPayload.count({ where: { receivedAt: { gte: since }, error: { not: null, notIn: REJECTED } } }),
    db.rawPayload.findMany({
      where: { kind: webhookKinds },
      orderBy: { receivedAt: "desc" },
      take: 30,
      select: { id: true, kind: true, dataStructure: true, source: true, documentVersion: true, signatureValid: true, error: true, processedAt: true, receivedAt: true, profileId: true },
    }),
    db.rawPayload.findMany({
      where: { error: { not: null, notIn: [...REJECTED, "unknown_user"] }, profileId: { not: null } },
      orderBy: { receivedAt: "desc" },
      take: 30,
      select: { id: true, kind: true, dataStructure: true, error: true, receivedAt: true, profileId: true },
    }),
  ]);
  const ratio = total7 ? invalid7 / total7 : 0;

  return (
    <>
      <PageHeader title="Integración" description="Webhooks de ROOK, firmas y errores de procesado. No se muestran payloads de salud." />
      <div className="mb-6 flex flex-wrap items-center gap-2 text-sm" aria-label="Entorno ROOK (solo lectura)">
        {(["sandbox", "production"] as const).map((e) => (
          <span key={e} className={cn("rounded-full border px-3 py-1", cfg.env === e ? "border-brand/50 bg-brand/10 text-brand" : "text-muted-foreground")} aria-current={cfg.env === e}>
            {e === "sandbox" ? "Sandbox" : "Producción"}
          </span>
        ))}
        {cfg.mock && <Badge variant="outline">ROOK_MOCK activo</Badge>}
        <Badge variant={cfg.signingKey ? "secondary" : "destructive"}>{cfg.signingKey ? "Firma de webhooks configurada" : "Sin ROOK_WEBHOOK_SIGNING_KEY"}</Badge>
        <span className="text-xs text-muted-foreground">Se cambia con variables de entorno, no desde aquí.</span>
      </div>
      <div className="grid gap-3 sm:grid-cols-4">
        <Stat label="Webhooks (7 d)" value={total7} />
        <Stat label="Firmas rechazadas (7 d)" value={invalid7} hint={`${(ratio * 100).toFixed(1)} % del total`} />
        <Stat label="Errores de procesado (7 d)" value={errors7} />
        <Stat label="Endpoints" value="2" hint="data · notifications" />
      </div>
      <ChartCard title="URLs para el portal de ROOK" className="mt-6">
        <ul className="space-y-1 font-mono text-xs">
          <li>Data webhook: {appUrl("/api/webhooks/rook/data")}</li>
          <li>Notification webhook (v2): {appUrl("/api/webhooks/rook/notifications")}</li>
          <li>redirect_url: {appUrl("/connect/callback")}</li>
        </ul>
      </ChartCard>
      <ChartCard title="Payloads con error" subtitle="Aceptados pero no procesados. Reprocesa tras corregir la causa." className="mt-6">
        {failing.length ? (
          <ul className="divide-y text-sm">
            {failing.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center gap-3 py-2">
                <span className="font-mono text-xs">{r.dataStructure ?? r.kind}</span>
                <span className="flex-1 truncate text-xs text-danger">{r.error}</span>
                <span className="text-xs text-muted-foreground">{dt.format(r.receivedAt)}</span>
                <AdminAction action={{ kind: "reprocessRaw", id: r.id }}>Reprocesar</AdminAction>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">Sin errores pendientes.</p>
        )}
      </ChartCard>
      <ChartCard title="Últimos webhooks" className="mt-6">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-xs text-muted-foreground">
              <tr className="border-b">
                <th className="py-2 pr-4 font-medium">Recibido</th>
                <th className="py-2 pr-4 font-medium">Tipo</th>
                <th className="py-2 pr-4 font-medium">Fuente</th>
                <th className="py-2 pr-4 font-medium">Firma</th>
                <th className="py-2 pr-4 font-medium">Estado</th>
                <th className="py-2 font-medium">Usuario</th>
              </tr>
            </thead>
            <tbody>
              {recent.map((r) => (
                <tr key={r.id} className="border-b last:border-0">
                  <td className="py-2 pr-4 text-xs text-muted-foreground">{dt.format(r.receivedAt)}</td>
                  <td className="py-2 pr-4 font-mono text-xs">
                    {r.dataStructure ?? "—"}
                    {r.documentVersion ? ` v${r.documentVersion}` : ""}
                  </td>
                  <td className="py-2 pr-4">{r.source ?? "—"}</td>
                  <td className="py-2 pr-4">{r.signatureValid ? <Badge variant="secondary">válida</Badge> : <Badge variant="outline">sin verificar</Badge>}</td>
                  <td className="py-2 pr-4 text-xs">{r.error ? <span className="text-danger">{r.error}</span> : r.processedAt ? "procesado" : "pendiente"}</td>
                  <td className="py-2 text-xs">
                    {r.profileId ? (
                      <Link href={`/admin/usuarios/${r.profileId}`} className="text-brand hover:underline">
                        ver
                      </Link>
                    ) : (
                      "—"
                    )}
                  </td>
                </tr>
              ))}
              {!recent.length && (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-muted-foreground">
                    Aún no ha llegado ningún webhook.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </ChartCard>
    </>
  );
}
