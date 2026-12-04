import type { Metadata } from "next";
import Link from "next/link";
import { Download } from "lucide-react";
import { RawJson } from "@/components/dashboard/json-viewer";
import { DashboardPage } from "@/components/dashboard/page";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/auth/guards";
import { RAW_KINDS, rawWhere, type RawFilters } from "@/lib/analytics/raw-filters";
import { db } from "@/lib/db";

export const metadata: Metadata = { title: "Datos en bruto" };

const PER_PAGE = 25;
const KIND_LABEL: Record<string, string> = { data: "Webhook", notification: "Notificación", pull: "Reconciliación", mock: "Simulado" };
const dt = new Intl.DateTimeFormat("es-ES", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });

export default async function RawDataPage({ searchParams }: { searchParams: Promise<RawFilters> }) {
  const profile = await requireUser();
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const where = rawWhere(profile.id, sp);
  const [items, total, types, sources] = await Promise.all([
    db.rawPayload.findMany({
      where,
      orderBy: { receivedAt: "desc" },
      skip: (page - 1) * PER_PAGE,
      take: PER_PAGE,
      select: { id: true, kind: true, dataStructure: true, source: true, documentVersion: true, datetime: true, receivedAt: true, processedAt: true, error: true },
    }),
    db.rawPayload.count({ where }),
    db.rawPayload.findMany({ where: { profileId: profile.id }, distinct: ["dataStructure"], select: { dataStructure: true } }),
    db.rawPayload.findMany({ where: { profileId: profile.id, source: { not: null } }, distinct: ["source"], select: { source: true } }),
  ]);
  const pages = Math.max(1, Math.ceil(total / PER_PAGE));
  const qs = (patch: Record<string, string | number | undefined>) => {
    const p = new URLSearchParams(Object.entries({ ...sp, ...patch }).filter(([, v]) => v !== undefined && v !== "") as [string, string][]);
    return `?${p.toString()}`;
  };

  return (
    <DashboardPage title="Datos en bruto" filters={false}>
      <p className="-mt-4 mb-6 max-w-2xl text-sm text-muted-foreground">
        Todo lo que ROOK nos ha enviado de tus dispositivos, tal cual llegó. Guardamos siempre el original; las gráficas se calculan a partir de él.
        Cada sincronización de tu dispositivo añade registros, y un mismo día puede llegar varias veces si sus datos cambian (por ejemplo, más pasos):
        para las gráficas se usa siempre la versión más reciente de cada día.
      </p>
      <form className="mb-4 flex flex-wrap items-end gap-2 text-sm" role="search" aria-label="Filtrar datos">
        <select name="kind" defaultValue={sp.kind ?? ""} aria-label="Origen" className="h-9 rounded-md border bg-input/30 px-2">
          <option value="">Todos los orígenes</option>
          {RAW_KINDS.map((k) => (
            <option key={k} value={k}>
              {KIND_LABEL[k]}
            </option>
          ))}
        </select>
        <select name="type" defaultValue={sp.type ?? ""} aria-label="Tipo" className="h-9 rounded-md border bg-input/30 px-2">
          <option value="">Todos los tipos</option>
          {types.flatMap((t) => (t.dataStructure ? [t.dataStructure] : [])).sort().map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
        <select name="source" defaultValue={sp.source ?? ""} aria-label="Wearable" className="h-9 rounded-md border bg-input/30 px-2">
          <option value="">Todos los wearables</option>
          {sources.flatMap((s) => (s.source ? [s.source] : [])).sort().map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <input type="date" name="from" defaultValue={sp.from} aria-label="Recibido desde" className="h-9 rounded-md border bg-input/30 px-2 [color-scheme:dark]" />
        <input type="date" name="to" defaultValue={sp.to} aria-label="Recibido hasta" className="h-9 rounded-md border bg-input/30 px-2 [color-scheme:dark]" />
        <button className="h-9 rounded-md border px-3">Filtrar</button>
        <div className="ml-auto flex gap-2">
          <Button asChild variant="outline" size="sm" className="rounded-full">
            <a href={`/app/datos/export${qs({ page: undefined, format: "json" })}`} download>
              <Download className="size-4" /> JSON
            </a>
          </Button>
          <Button asChild variant="outline" size="sm" className="rounded-full">
            <a href="/app/datos/export?format=csv" download>
              <Download className="size-4" /> CSV de métricas
            </a>
          </Button>
        </div>
      </form>

      <div className="overflow-x-auto rounded-2xl border">
        <table className="w-full text-left text-sm">
          <thead className="text-xs text-muted-foreground">
            <tr className="border-b">
              <th className="px-4 py-3 font-medium">Recibido</th>
              <th className="px-4 py-3 font-medium">Tipo</th>
              <th className="px-4 py-3 font-medium">Wearable</th>
              <th className="hidden px-4 py-3 font-medium md:table-cell">Fecha del dato</th>
              <th className="hidden px-4 py-3 font-medium md:table-cell">Versión</th>
              <th className="px-4 py-3 font-medium">Estado</th>
              <th className="px-4 py-3 font-medium">Contenido</th>
            </tr>
          </thead>
          <tbody>
            {items.map((r) => (
              <tr key={r.id} className="border-b align-top last:border-0">
                <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">{dt.format(r.receivedAt)}</td>
                <td className="px-4 py-3">
                  <p className="font-mono text-xs">{r.dataStructure ?? "—"}</p>
                  <p className="text-xs text-muted-foreground">{KIND_LABEL[r.kind] ?? r.kind}</p>
                </td>
                <td className="px-4 py-3">{r.source ?? "—"}</td>
                <td className="hidden whitespace-nowrap px-4 py-3 text-muted-foreground md:table-cell">{r.datetime ? dt.format(r.datetime) : "—"}</td>
                <td className="hidden px-4 py-3 font-mono text-xs md:table-cell">{r.documentVersion ?? "—"}</td>
                <td className="px-4 py-3">
                  {r.error ? <Badge variant="destructive">Error</Badge> : r.processedAt ? <Badge variant="secondary">Procesado</Badge> : <Badge variant="outline">Pendiente</Badge>}
                </td>
                <td className="px-4 py-3">
                  <RawJson id={r.id} />
                </td>
              </tr>
            ))}
            {!items.length && (
              <tr>
                <td colSpan={7} className="px-4 py-10 text-center text-muted-foreground">
                  No hay datos con estos filtros.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <nav className="mt-4 flex items-center justify-between text-sm text-muted-foreground" aria-label="Paginación">
        <span>
          {total} registros · página {page} de {pages}
        </span>
        <div className="flex gap-2">
          {page > 1 ? (
            <Link href={qs({ page: page - 1 })} className="rounded-md border px-3 py-1.5 hover:text-foreground">
              Anterior
            </Link>
          ) : null}
          {page < pages ? (
            <Link href={qs({ page: page + 1 })} className="rounded-md border px-3 py-1.5 hover:text-foreground">
              Siguiente
            </Link>
          ) : null}
        </div>
      </nav>
    </DashboardPage>
  );
}
