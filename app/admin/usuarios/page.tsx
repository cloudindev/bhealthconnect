import type { Metadata } from "next";
import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { PageHeader } from "@/components/admin/page-header";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { requireAdmin } from "@/lib/auth/guards";
import { db } from "@/lib/db";
import { DEVICES } from "@/lib/devices";

export const metadata: Metadata = { title: "Usuarios" };
const fmt = new Intl.DateTimeFormat("es-ES", { day: "2-digit", month: "short", year: "2-digit" });
const PER_PAGE = 50;

type SP = { q?: string; status?: string; source?: string; biow?: string; data?: string; page?: string };

export default async function UsersPage({ searchParams }: { searchParams: Promise<SP> }) {
  await requireAdmin();
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const stale = new Date(Date.now() - 3 * 86_400_000);
  const where: Prisma.ProfileWhereInput = {
    deletedAt: null,
    ...(sp.q ? { OR: [{ email: { contains: sp.q.toLowerCase() } }, { fullName: { contains: sp.q, mode: "insensitive" } }] } : {}),
    ...(sp.status === "disabled" ? { disabledAt: { not: null } } : sp.status === "active" ? { disabledAt: null } : sp.status === "admin" ? { role: "ADMIN" } : {}),
    ...(sp.source ? { connections: { some: { dataSource: sp.source, status: { not: "DISCONNECTED" } } } } : {}),
    ...(sp.biow === "yes" ? { biowDevices: { some: { status: { not: "UNLINKED" } } } } : sp.biow === "no" ? { biowDevices: { none: { status: { not: "UNLINKED" } } } } : {}),
    ...(sp.data === "stale"
      ? { connections: { some: { status: "CONNECTED" }, none: { lastDataAt: { gte: stale } } } }
      : sp.data === "none"
        ? { connections: { none: { status: "CONNECTED" } } }
        : {}),
  };
  const [users, total] = await Promise.all([
    db.profile.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PER_PAGE,
      take: PER_PAGE,
      select: {
        id: true,
        email: true,
        fullName: true,
        role: true,
        disabledAt: true,
        createdAt: true,
        connections: { select: { dataSource: true, status: true, lastDataAt: true } },
        biowDevices: { where: { status: { not: "UNLINKED" } }, select: { status: true } },
      },
    }),
    db.profile.count({ where }),
  ]);
  const qs = (p: number) => `?${new URLSearchParams({ ...Object.fromEntries(Object.entries(sp).filter(([, v]) => v)), page: String(p) }).toString()}`;
  const select = "h-9 rounded-md border bg-input/30 px-2 text-sm";

  return (
    <>
      <PageHeader title="Usuarios" description={`${total} cuentas`} />
      <form className="mb-4 flex flex-wrap gap-2" role="search">
        <input name="q" defaultValue={sp.q} placeholder="Email o nombre…" aria-label="Buscar" className="h-9 rounded-md border bg-input/30 px-3 text-sm" />
        <select name="status" defaultValue={sp.status ?? ""} aria-label="Estado" className={select}>
          <option value="">Todos</option>
          <option value="active">Activos</option>
          <option value="disabled">Desactivados</option>
          <option value="admin">Administradores</option>
        </select>
        <select name="source" defaultValue={sp.source ?? ""} aria-label="Fuente" className={select}>
          <option value="">Cualquier fuente</option>
          {DEVICES.map((d) => (
            <option key={d.dataSource} value={d.dataSource}>
              {d.name}
            </option>
          ))}
        </select>
        <select name="biow" defaultValue={sp.biow ?? ""} aria-label="biow" className={select}>
          <option value="">Con o sin biow</option>
          <option value="yes">Con biow</option>
          <option value="no">Sin biow</option>
        </select>
        <select name="data" defaultValue={sp.data ?? ""} aria-label="Último dato" className={select}>
          <option value="">Cualquier último dato</option>
          <option value="stale">Conectado sin datos en 3 días</option>
          <option value="none">Sin wearable conectado</option>
        </select>
        <button className="h-9 rounded-md border px-3 text-sm">Filtrar</button>
      </form>
      <div className="overflow-hidden rounded-2xl border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Usuario</TableHead>
              <TableHead>Wearables</TableHead>
              <TableHead className="hidden md:table-cell">biow</TableHead>
              <TableHead className="hidden md:table-cell">Último dato</TableHead>
              <TableHead className="hidden lg:table-cell">Alta</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {users.map((u) => {
              const last = u.connections.reduce<Date | null>((a, c) => (c.lastDataAt && (!a || c.lastDataAt > a) ? c.lastDataAt : a), null);
              return (
                <TableRow key={u.id}>
                  <TableCell>
                    <Link href={`/admin/usuarios/${u.id}`} className="font-medium hover:text-brand">
                      {u.email}
                    </Link>
                    <p className="text-xs text-muted-foreground">
                      {u.fullName ?? "—"} {u.role === "ADMIN" && <Badge variant="outline">admin</Badge>} {u.disabledAt && <Badge variant="destructive">desactivado</Badge>}
                    </p>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      {u.connections
                        .filter((c) => c.status !== "DISCONNECTED")
                        .map((c) => (
                          <Badge key={c.dataSource} variant={c.status === "CONNECTED" ? "secondary" : "outline"}>
                            {c.dataSource}
                            {c.status !== "CONNECTED" && " ⚠"}
                          </Badge>
                        ))}
                    </div>
                  </TableCell>
                  <TableCell className="hidden text-sm md:table-cell">{u.biowDevices.length || "—"}</TableCell>
                  <TableCell className="hidden text-sm text-muted-foreground md:table-cell">{last ? fmt.format(last) : "—"}</TableCell>
                  <TableCell className="hidden text-sm text-muted-foreground lg:table-cell">{fmt.format(u.createdAt)}</TableCell>
                </TableRow>
              );
            })}
            {!users.length && (
              <TableRow>
                <TableCell colSpan={5} className="py-10 text-center text-muted-foreground">
                  Sin resultados.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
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
