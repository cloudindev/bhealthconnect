import type { Metadata } from "next";
import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { PageHeader } from "@/components/admin/page-header";
import { requireAdmin } from "@/lib/auth/guards";
import { db } from "@/lib/db";

export const metadata: Metadata = { title: "Auditoría" };
const dt = new Intl.DateTimeFormat("es-ES", { day: "2-digit", month: "short", year: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" });
const PER_PAGE = 50;

export default async function AuditPage({ searchParams }: { searchParams: Promise<{ action?: string; actor?: string; target?: string; from?: string; to?: string; page?: string }> }) {
  await requireAdmin();
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  let actorId: string | undefined;
  if (sp.actor) actorId = sp.actor.includes("@") ? ((await db.profile.findUnique({ where: { email: sp.actor.toLowerCase() }, select: { id: true } }))?.id ?? "00000000-0000-0000-0000-000000000000") : sp.actor;
  const date: Prisma.DateTimeFilter = {};
  if (sp.from && /^\d{4}-\d{2}-\d{2}$/.test(sp.from)) date.gte = new Date(`${sp.from}T00:00:00Z`);
  if (sp.to && /^\d{4}-\d{2}-\d{2}$/.test(sp.to)) date.lte = new Date(`${sp.to}T23:59:59Z`);
  const where: Prisma.AuditLogWhereInput = {
    ...(sp.action ? { action: { startsWith: sp.action } } : {}),
    ...(actorId && /^[0-9a-f-]{36}$/.test(actorId) ? { actorId } : {}),
    ...(sp.target ? { target: sp.target } : {}),
    ...(date.gte || date.lte ? { createdAt: date } : {}),
  };
  const [rows, total] = await Promise.all([db.auditLog.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * PER_PAGE, take: PER_PAGE }), db.auditLog.count({ where })]);
  const actors = await db.profile.findMany({ where: { id: { in: [...new Set(rows.map((r) => r.actorId).filter((x): x is string => Boolean(x)))] } }, select: { id: true, email: true } });
  const email = new Map(actors.map((a) => [a.id, a.email]));
  const qs = (p: number) => `?${new URLSearchParams({ ...Object.fromEntries(Object.entries(sp).filter(([, v]) => v)), page: String(p) }).toString()}`;

  return (
    <>
      <PageHeader title="Auditoría" description={`${total} registros`} />
      <form className="mb-4 flex flex-wrap gap-2 text-sm" role="search">
        <input name="action" defaultValue={sp.action} placeholder="Acción (prefijo: admin., biow., rook.…)" aria-label="Acción" className="h-9 w-72 rounded-md border bg-input/30 px-3" />
        <input name="actor" defaultValue={sp.actor} placeholder="Actor (email o id)" aria-label="Actor" className="h-9 rounded-md border bg-input/30 px-3" />
        <input name="target" defaultValue={sp.target} placeholder="Objetivo (id)" aria-label="Objetivo" className="h-9 rounded-md border bg-input/30 px-3" />
        <input type="date" name="from" defaultValue={sp.from} aria-label="Desde" className="h-9 rounded-md border bg-input/30 px-2 [color-scheme:dark]" />
        <input type="date" name="to" defaultValue={sp.to} aria-label="Hasta" className="h-9 rounded-md border bg-input/30 px-2 [color-scheme:dark]" />
        <button className="h-9 rounded-md border px-3">Filtrar</button>
      </form>
      <div className="overflow-x-auto rounded-2xl border">
        <table className="w-full text-left text-sm">
          <thead className="text-xs text-muted-foreground">
            <tr className="border-b">
              <th className="px-4 py-3 font-medium">Fecha</th>
              <th className="px-4 py-3 font-medium">Acción</th>
              <th className="px-4 py-3 font-medium">Actor</th>
              <th className="px-4 py-3 font-medium">Objetivo</th>
              <th className="px-4 py-3 font-medium">Detalle</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-b align-top last:border-0">
                <td className="whitespace-nowrap px-4 py-2 text-xs text-muted-foreground">{dt.format(r.createdAt)}</td>
                <td className="px-4 py-2 font-mono text-xs">{r.action}</td>
                <td className="px-4 py-2 text-xs">{r.actorId ? (email.get(r.actorId) ?? <span className="text-muted-foreground">{r.actorId.slice(0, 8)}… (eliminado)</span>) : <span className="text-muted-foreground">sistema</span>}</td>
                <td className="px-4 py-2 font-mono text-xs">
                  {r.target && /^[0-9a-f-]{36}$/.test(r.target) ? (
                    <Link href={`/admin/usuarios/${r.target}`} className="text-brand hover:underline">
                      {r.target.slice(0, 8)}…
                    </Link>
                  ) : (
                    (r.target?.slice(0, 26) ?? "—")
                  )}
                </td>
                <td className="max-w-md truncate px-4 py-2 font-mono text-[11px] text-muted-foreground" title={r.meta ? JSON.stringify(r.meta) : ""}>
                  {r.meta ? JSON.stringify(r.meta) : ""}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <nav className="mt-4 flex justify-end gap-2 text-sm" aria-label="Paginación">
        {page > 1 && (
          <Link href={qs(page - 1)} className="rounded-md border px-3 py-1.5">
            Anterior
          </Link>
        )}
        {page * PER_PAGE < total && (
          <Link href={qs(page + 1)} className="rounded-md border px-3 py-1.5">
            Siguiente
          </Link>
        )}
      </nav>
    </>
  );
}
