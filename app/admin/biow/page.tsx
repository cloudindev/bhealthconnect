import type { Metadata } from "next";
import Link from "next/link";
import { Download, FileText } from "lucide-react";
import type { BiowDeviceStatus, Prisma } from "@prisma/client";
import { BiowReview } from "@/components/admin/biow-review";
import { PageHeader } from "@/components/admin/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { requireAdmin } from "@/lib/auth/guards";
import { db } from "@/lib/db";

export const metadata: Metadata = { title: "Dispositivos biow" };

const LABEL: Record<BiowDeviceStatus, string> = { PENDING_VERIFICATION: "Pendiente", ACTIVE: "Verificado", REJECTED: "Rechazado", UNLINKED: "Desvinculado" };
const VARIANT = { PENDING_VERIFICATION: "outline", ACTIVE: "default", REJECTED: "destructive", UNLINKED: "secondary" } as const;
const fmt = new Intl.DateTimeFormat("es-ES", { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" });

export default async function AdminBiowPage({ searchParams }: { searchParams: Promise<{ q?: string; status?: string }> }) {
  await requireAdmin();
  const { q, status } = await searchParams;
  const term = q?.trim();
  const where: Prisma.BiowDeviceWhereInput = {
    ...(status && status in LABEL ? { status: status as BiowDeviceStatus } : { status: { not: "UNLINKED" } }),
    ...(term ? { OR: [{ serialNumber: { contains: term.toUpperCase() } }, { profile: { email: { contains: term.toLowerCase() } } }] } : {}),
  };
  const [devices, counts, attempts] = await Promise.all([
    db.biowDevice.findMany({ where, include: { profile: { select: { email: true, fullName: true } } }, orderBy: [{ status: "asc" }, { linkedAt: "desc" }], take: 300 }),
    db.biowDevice.groupBy({ by: ["status"], _count: true }),
    db.auditLog.findMany({ where: { action: "biow.duplicate_attempt" }, orderBy: { createdAt: "desc" }, take: 50 }),
  ]);
  const count = Object.fromEntries(counts.map((c) => [c.status, c._count])) as Partial<Record<BiowDeviceStatus, number>>;

  // Intentos de alta de un nº de serie ya registrado en otra cuenta
  const actorIds = [...new Set(attempts.map((a) => a.actorId).filter((x): x is string => Boolean(x)))];
  const targetIds = [...new Set(attempts.map((a) => a.target).filter((x): x is string => Boolean(x)))];
  const [actors, targets] = await Promise.all([
    db.profile.findMany({ where: { id: { in: actorIds } }, select: { id: true, email: true } }),
    db.biowDevice.findMany({ where: { id: { in: targetIds } }, select: { id: true, serialNumber: true, profile: { select: { email: true } } } }),
  ]);
  const actorEmail = new Map(actors.map((a) => [a.id, a.email]));
  const target = new Map(targets.map((t) => [t.id, t]));

  return (
    <>
      <PageHeader
        title="Dispositivos biow"
        description="Vinculaciones por número de serie. Verifica la prueba de compra o recházala con un motivo."
        actions={
          <Button asChild variant="outline" className="rounded-full">
            <a href="/admin/biow/export" download>
              <Download className="size-4" /> Exportar CSV
            </a>
          </Button>
        }
      />
      <div className="mb-8 grid gap-3 sm:grid-cols-4">
        {(["PENDING_VERIFICATION", "ACTIVE", "REJECTED", "UNLINKED"] as const).map((s) => (
          <Link key={s} href={`/admin/biow?status=${s}`} className="rounded-2xl border bg-card p-4 transition hover:border-brand/40">
            <p className="text-xs text-muted-foreground">{LABEL[s]}</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums">{count[s] ?? 0}</p>
          </Link>
        ))}
      </div>
      <form className="mb-4 flex flex-wrap gap-2" role="search">
        <input name="q" defaultValue={q} placeholder="Nº de serie o email…" className="h-9 rounded-md border bg-input/30 px-3 text-sm" aria-label="Buscar por número de serie o email" />
        <select name="status" defaultValue={status ?? ""} className="h-9 rounded-md border bg-input/30 px-3 text-sm" aria-label="Estado">
          <option value="">Activos (sin desvinculados)</option>
          {Object.entries(LABEL).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
        <button className="h-9 rounded-md border px-3 text-sm">Filtrar</button>
      </form>
      <div className="overflow-hidden rounded-2xl border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nº de serie</TableHead>
              <TableHead>Usuario</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead className="hidden md:table-cell">Compra</TableHead>
              <TableHead className="hidden md:table-cell">Prueba</TableHead>
              <TableHead className="hidden lg:table-cell">Vinculado</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {devices.map((d) => (
              <TableRow key={d.id}>
                <TableCell>
                  <p className="font-mono text-sm">{d.serialNumber}</p>
                  {d.model && <p className="text-xs text-muted-foreground">{d.model}</p>}
                </TableCell>
                <TableCell>
                  <p className="text-sm">{d.profile.email}</p>
                  {d.profile.fullName && <p className="text-xs text-muted-foreground">{d.profile.fullName}</p>}
                </TableCell>
                <TableCell>
                  <Badge variant={VARIANT[d.status]}>{LABEL[d.status]}</Badge>
                  {d.rejectReason && d.status === "REJECTED" && <p className="mt-1 max-w-48 truncate text-xs text-muted-foreground" title={d.rejectReason}>{d.rejectReason}</p>}
                </TableCell>
                <TableCell className="hidden text-sm text-muted-foreground md:table-cell">{d.purchasedAt ? fmt.format(d.purchasedAt) : "—"}</TableCell>
                <TableCell className="hidden md:table-cell">
                  {d.proofUrl ? (
                    <a href={`/app/dispositivos/biow/${d.id}/prueba`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-sm text-brand hover:underline">
                      <FileText className="size-4" /> Ver
                    </a>
                  ) : (
                    <span className="text-sm text-muted-foreground">—</span>
                  )}
                </TableCell>
                <TableCell className="hidden text-sm text-muted-foreground lg:table-cell">{fmt.format(d.linkedAt)}</TableCell>
                <TableCell>
                  <BiowReview id={d.id} serial={d.serialNumber} status={d.status} />
                </TableCell>
              </TableRow>
            ))}
            {!devices.length && (
              <TableRow>
                <TableCell colSpan={7} className="py-10 text-center text-muted-foreground">
                  No hay dispositivos con estos filtros.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <section aria-labelledby="dups" className="mt-12">
        <h2 id="dups" className="text-xl font-medium">
          Posibles duplicados
        </h2>
        <p className="mb-4 mt-1 text-sm text-muted-foreground">Intentos de vincular un número de serie que ya está en otra cuenta.</p>
        {attempts.length ? (
          <ul className="divide-y rounded-2xl border">
            {attempts.map((a) => {
              const t = a.target ? target.get(a.target) : undefined;
              return (
                <li key={a.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm">
                  <span>
                    <span className="font-mono">{t?.serialNumber ?? "—"}</span> · intento de <b>{(a.actorId && actorEmail.get(a.actorId)) ?? "cuenta borrada"}</b>
                    {t && <> · registrado por {t.profile.email}</>}
                  </span>
                  <span className="text-xs text-muted-foreground">{fmt.format(a.createdAt)}</span>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="rounded-2xl border border-dashed p-6 text-center text-sm text-muted-foreground">Sin intentos duplicados.</p>
        )}
      </section>
    </>
  );
}
