import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Eye } from "lucide-react";
import { AdminAction, AdminDeleteUser } from "@/components/admin/admin-buttons";
import { PageHeader } from "@/components/admin/page-header";
import { ChartCard } from "@/components/dashboard/blocks";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { requireAdmin } from "@/lib/auth/guards";
import { CONSENT_SCOPES, currentConsent } from "@/lib/consent";
import { db } from "@/lib/db";

/** "Importar histórico de ROOK" recorre 90 días: necesita más de los 60 s por defecto. */
export const maxDuration = 300;

export const metadata: Metadata = { title: "Ficha de usuario" };
const dt = new Intl.DateTimeFormat("es-ES", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });

export default async function UserDetail({ params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const u = await db.profile.findUnique({
    where: { id },
    include: { connections: { orderBy: { createdAt: "asc" } }, biowDevices: { orderBy: { linkedAt: "asc" } }, consents: { orderBy: { acceptedAt: "desc" } } },
  });
  if (!u) notFound();
  const [audit, incidents, metricsCount, rawCount] = await Promise.all([
    db.auditLog.findMany({ where: { OR: [{ target: id }, { actorId: id }] }, orderBy: { createdAt: "desc" }, take: 40 }),
    db.incident.findMany({ where: { profileId: id }, orderBy: { createdAt: "desc" }, take: 20 }),
    db.dailyMetric.count({ where: { profileId: id } }),
    db.rawPayload.count({ where: { profileId: id } }),
  ]);
  const consent = currentConsent(u.consents);
  const timeline = [
    ...audit.map((a) => ({ at: a.createdAt, text: a.action, kind: "audit" as const })),
    ...incidents.map((i) => ({ at: i.createdAt, text: `${i.action}${i.dataSource ? ` · ${i.dataSource}` : ""}${i.resolvedAt ? " (resuelta)" : ""}`, kind: "incident" as const })),
  ].sort((a, b) => b.at.getTime() - a.at.getTime());
  const self = admin.id === u.id;

  return (
    <>
      <PageHeader
        title={u.fullName ?? u.email}
        description={`${u.email} · alta ${dt.format(u.createdAt)} · ${u.timeZone}`}
        actions={
          <div className="flex flex-wrap gap-2">
            <Button asChild size="sm" variant="outline">
              <Link href={`/admin/usuarios/${u.id}/panel`}>
                <Eye className="size-4" /> Ver panel (solo lectura)
              </Link>
            </Button>
            {!self && <AdminAction action={{ kind: "role", id: u.id, role: u.role === "ADMIN" ? "USER" : "ADMIN" }}>{u.role === "ADMIN" ? "Quitar admin" : "Hacer admin"}</AdminAction>}
            {!self && <AdminAction action={{ kind: "disable", id: u.id, disabled: !u.disabledAt }}>{u.disabledAt ? "Reactivar" : "Desactivar"}</AdminAction>}
            <AdminAction action={{ kind: "reprocessUser", id: u.id }} variant="ghost">
              Reprocesar datos
            </AdminAction>
            <AdminAction action={{ kind: "importHistory", id: u.id }} variant="ghost">
              Importar histórico de ROOK
            </AdminAction>
            {!self && <AdminDeleteUser id={u.id} email={u.email} />}
          </div>
        }
      />
      <div className="mb-6 flex flex-wrap gap-2">
        <Badge variant="outline">{u.role}</Badge>
        {u.disabledAt && <Badge variant="destructive">Desactivado desde {dt.format(u.disabledAt)}</Badge>}
        {!u.onboardedAt && <Badge variant="outline">Onboarding sin terminar</Badge>}
        <Badge variant="secondary">{metricsCount} días-métrica</Badge>
        <Badge variant="secondary">{rawCount} documentos en bruto</Badge>
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <ChartCard title="Conexiones">
          {u.connections.length ? (
            <ul className="divide-y text-sm">
              {u.connections.map((c) => (
                <li key={c.id} className="flex items-center justify-between py-2">
                  <span>
                    {c.dataSource} {c.isPrimary && <Badge variant="outline">principal</Badge>}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {c.status} · último dato {c.lastDataAt ? dt.format(c.lastDataAt) : "—"}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">Sin conexiones.</p>
          )}
        </ChartCard>
        <ChartCard title="biow">
          {u.biowDevices.length ? (
            <ul className="divide-y text-sm">
              {u.biowDevices.map((b) => (
                <li key={b.id} className="flex items-center justify-between py-2">
                  <span className="font-mono">{b.serialNumber}</span>
                  <span className="text-xs text-muted-foreground">{b.status}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">Sin biow vinculado.</p>
          )}
          <Link href={`/admin/biow?q=${encodeURIComponent(u.email)}`} className="mt-3 inline-block text-xs text-brand hover:underline">
            Gestionar en Dispositivos biow
          </Link>
        </ChartCard>
        <ChartCard title="Consentimientos" subtitle={consent ? `v${consent.version} · ${dt.format(consent.acceptedAt)}` : "Sin consentimiento vigente"}>
          <ul className="space-y-1 text-sm">
            {Object.entries(CONSENT_SCOPES).map(([k, v]) => (
              <li key={k} className="flex justify-between gap-4">
                <span className="text-muted-foreground">{v.label}</span>
                <span>{consent?.scopes.includes(k) ? "Sí" : "No"}</span>
              </li>
            ))}
          </ul>
        </ChartCard>
        <ChartCard title="Actividad reciente">
          <ol className="max-h-80 space-y-1.5 overflow-auto text-xs">
            {timeline.map((t, i) => (
              <li key={i} className="flex gap-3">
                <span className="shrink-0 text-muted-foreground tabular-nums">{dt.format(t.at)}</span>
                <span className={t.kind === "incident" ? "text-warn" : ""}>{t.text}</span>
              </li>
            ))}
            {!timeline.length && <li className="text-muted-foreground">Sin actividad.</li>}
          </ol>
        </ChartCard>
      </div>
    </>
  );
}
