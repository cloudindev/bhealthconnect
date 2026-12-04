import type { Metadata } from "next";
import { InviteForms, InviteRowActions } from "@/components/admin/invite-forms";
import { PageHeader } from "@/components/admin/page-header";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { requireAdmin } from "@/lib/auth/guards";
import { db } from "@/lib/db";
import { effectiveStatus } from "@/lib/invites";

export const metadata: Metadata = { title: "Invitaciones" };

const LABEL = { PENDING: "Pendiente", OPENED: "Abierta", CONNECTED: "Conectada", EXPIRED: "Caducada", REVOKED: "Revocada" } as const;
const VARIANT = { PENDING: "outline", OPENED: "secondary", CONNECTED: "default", EXPIRED: "outline", REVOKED: "destructive" } as const;
const fmt = new Intl.DateTimeFormat("es-ES", { day: "2-digit", month: "short", year: "numeric" });

export default async function InvitesPage({ searchParams }: { searchParams: Promise<{ q?: string; status?: string }> }) {
  await requireAdmin();
  const { q, status } = await searchParams;
  const invites = await db.invite.findMany({
    where: { ...(q ? { email: { contains: q.toLowerCase() } } : {}), ...(status && status in LABEL ? { status: status as keyof typeof LABEL } : {}) },
    orderBy: { lastSentAt: "desc" },
    take: 200,
  });
  return (
    <>
      <PageHeader title="Invitaciones" description="Invita por email a conectar wearables. El enlace sirve hasta que caduca para añadir más dispositivos." />
      <InviteForms />
      <form className="mb-4 mt-10 flex flex-wrap gap-2" role="search">
        <input name="q" defaultValue={q} placeholder="Buscar email…" className="h-9 rounded-md border bg-input/30 px-3 text-sm" aria-label="Buscar por email" />
        <select name="status" defaultValue={status ?? ""} className="h-9 rounded-md border bg-input/30 px-3 text-sm" aria-label="Estado">
          <option value="">Todos los estados</option>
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
              <TableHead>Email</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead className="hidden md:table-cell">Envíos</TableHead>
              <TableHead className="hidden md:table-cell">Último envío</TableHead>
              <TableHead className="hidden lg:table-cell">Caduca</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {invites.map((i) => {
              const s = effectiveStatus(i);
              return (
                <TableRow key={i.id}>
                  <TableCell>
                    <p className="font-medium">{i.email}</p>
                    {i.name && <p className="text-xs text-muted-foreground">{i.name}</p>}
                  </TableCell>
                  <TableCell>
                    <Badge variant={VARIANT[s]}>{LABEL[s]}</Badge>
                  </TableCell>
                  <TableCell className="hidden font-mono md:table-cell">{i.sentCount}</TableCell>
                  <TableCell className="hidden text-muted-foreground md:table-cell">{fmt.format(i.lastSentAt)}</TableCell>
                  <TableCell className="hidden text-muted-foreground lg:table-cell">{fmt.format(i.expiresAt)}</TableCell>
                  <TableCell>
                    <InviteRowActions id={i.id} canResend={s !== "REVOKED"} canRevoke={s === "PENDING" || s === "OPENED"} />
                  </TableCell>
                </TableRow>
              );
            })}
            {!invites.length && (
              <TableRow>
                <TableCell colSpan={6} className="py-10 text-center text-muted-foreground">
                  Sin invitaciones todavía.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </>
  );
}
