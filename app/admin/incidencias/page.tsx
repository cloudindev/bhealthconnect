import type { Metadata } from "next";
import Link from "next/link";
import type { IncidentSeverity, Prisma } from "@prisma/client";
import { AdminAction } from "@/components/admin/admin-buttons";
import { PageHeader } from "@/components/admin/page-header";
import { Badge } from "@/components/ui/badge";
import { requireAdmin } from "@/lib/auth/guards";
import { db } from "@/lib/db";

export const metadata: Metadata = { title: "Incidencias" };
const dt = new Intl.DateTimeFormat("es-ES", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });
const SEV: Record<IncidentSeverity, "outline" | "secondary" | "destructive"> = { INFO: "secondary", WARN: "outline", ERROR: "destructive" };
const RECONNECTABLE = new Set(["user_permission_failed", "user_data_sync_stalled"]);
const LABEL: Record<string, string> = {
  user_permission_failed: "Permisos revocados",
  user_data_sync_stalled: "Sincronización parada",
  user_shared_account_detected: "Cuenta compartida detectada",
  data_transmission_failed: "Fallo de transmisión",
  user_deleted: "Usuario borrado en ROOK",
  account_deleted_rook_pending: "Revocación pendiente en ROOK",
};

export default async function IncidentsPage({ searchParams }: { searchParams: Promise<{ state?: string; severity?: string }> }) {
  await requireAdmin();
  const sp = await searchParams;
  const where: Prisma.IncidentWhereInput = {
    ...(sp.state === "resolved" ? { resolvedAt: { not: null } } : sp.state === "all" ? {} : { resolvedAt: null }),
    ...(sp.severity && ["INFO", "WARN", "ERROR"].includes(sp.severity) ? { severity: sp.severity as IncidentSeverity } : { severity: { in: ["WARN", "ERROR"] } }),
  };
  const items = await db.incident.findMany({ where, orderBy: { createdAt: "desc" }, take: 200, include: { profile: { select: { id: true, email: true } } } });
  return (
    <>
      <PageHeader title="Incidencias" description="Notificaciones warn/error de ROOK y operaciones pendientes. Una abierta por usuario, fuente y tipo." />
      <form className="mb-4 flex flex-wrap gap-2 text-sm" role="search">
        <select name="state" defaultValue={sp.state ?? ""} aria-label="Estado" className="h-9 rounded-md border bg-input/30 px-2">
          <option value="">Abiertas</option>
          <option value="resolved">Resueltas</option>
          <option value="all">Todas</option>
        </select>
        <select name="severity" defaultValue={sp.severity ?? ""} aria-label="Gravedad" className="h-9 rounded-md border bg-input/30 px-2">
          <option value="">Warn y error</option>
          <option value="ERROR">Solo error</option>
          <option value="WARN">Solo warn</option>
          <option value="INFO">Info</option>
        </select>
        <button className="h-9 rounded-md border px-3">Filtrar</button>
      </form>
      <ul className="divide-y rounded-2xl border">
        {items.map((i) => (
          <li key={i.id} className="flex flex-wrap items-center gap-3 px-4 py-3 text-sm">
            <Badge variant={SEV[i.severity]}>{i.severity}</Badge>
            <div className="min-w-0 flex-1">
              <p className="font-medium">
                {LABEL[i.action] ?? i.action}
                {i.dataSource && <span className="text-muted-foreground"> · {i.dataSource}</span>}
              </p>
              <p className="truncate text-xs text-muted-foreground">
                {i.profile ? (
                  <Link href={`/admin/usuarios/${i.profile.id}`} className="hover:text-foreground">
                    {i.profile.email}
                  </Link>
                ) : (
                  "Sin usuario"
                )}{" "}
                · {dt.format(i.createdAt)}
                {i.emailedAt && ` · email enviado ${dt.format(i.emailedAt)}`}
                {i.resolvedAt && ` · resuelta ${dt.format(i.resolvedAt)}`}
                {i.message && ` · ${i.message}`}
              </p>
            </div>
            {!i.resolvedAt && (
              <div className="flex gap-2">
                {RECONNECTABLE.has(i.action) && i.profile && <AdminAction action={{ kind: "reconnect", id: i.id }}>Enviar email de reconexión</AdminAction>}
                <AdminAction action={{ kind: "resolve", id: i.id }} variant="ghost">
                  Marcar resuelta
                </AdminAction>
              </div>
            )}
          </li>
        ))}
        {!items.length && <li className="px-4 py-10 text-center text-sm text-muted-foreground">No hay incidencias con estos filtros.</li>}
      </ul>
    </>
  );
}
