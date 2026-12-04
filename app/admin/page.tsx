import type { Metadata } from "next";
import { StackedChart } from "@/components/charts/stacked-chart";
import { BarList, Stat } from "@/components/admin/stat";
import { PageHeader } from "@/components/admin/page-header";
import { ChartCard } from "@/components/dashboard/blocks";
import { requireAdmin } from "@/lib/auth/guards";
import { addDays } from "@/lib/analytics/trends";
import { db } from "@/lib/db";

export const metadata: Metadata = { title: "Resumen" };

/** Lunes (UTC) de la semana de una fecha. */
const weekStart = (d: Date) => addDays(d.toISOString().slice(0, 10), -((d.getUTCDay() + 6) % 7));

export default async function AdminHome() {
  await requireAdmin();
  const since = new Date(Date.now() - 7 * 86_400_000);
  const twelveWeeks = new Date(Date.now() - 84 * 86_400_000);
  const [total, active, withWearable, biow, incidents, bySource, signups, connectionsNew] = await Promise.all([
    db.profile.count({ where: { deletedAt: null } }),
    db.profile.count({ where: { deletedAt: null, connections: { some: { lastDataAt: { gte: since } } } } }),
    db.profile.count({ where: { deletedAt: null, connections: { some: { status: "CONNECTED" } } } }),
    db.biowDevice.count({ where: { status: { not: "UNLINKED" } } }),
    db.incident.count({ where: { resolvedAt: null, severity: { in: ["WARN", "ERROR"] } } }),
    db.connection.groupBy({ by: ["dataSource"], where: { status: "CONNECTED" }, _count: true }),
    db.profile.findMany({ where: { createdAt: { gte: twelveWeeks } }, select: { createdAt: true } }),
    db.connection.findMany({ where: { connectedAt: { gte: twelveWeeks } }, select: { connectedAt: true } }),
  ]);
  const weeks = Array.from({ length: 12 }, (_, i) => addDays(weekStart(new Date()), -7 * (11 - i)));
  const perWeek = weeks.map((w) => ({
    date: w,
    altas: signups.filter((s) => weekStart(s.createdAt) === w).length,
    conexiones: connectionsNew.filter((c) => c.connectedAt && weekStart(c.connectedAt) === w).length,
  }));
  const sources = bySource.map((s) => ({ label: s.dataSource, value: s._count })).sort((a, b) => b.value - a.value);

  return (
    <>
      <PageHeader title="Resumen" description="Estado general de biow Health Connect." />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <Stat label="Usuarios" value={total} href="/admin/usuarios" />
        <Stat label="Activos (datos 7 d)" value={active} />
        <Stat label="Con ≥ 1 wearable" value={withWearable} />
        <Stat label="biow vinculados" value={biow} href="/admin/biow" />
        <Stat label="Incidencias abiertas" value={incidents} href="/admin/incidencias" />
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <ChartCard title="Altas y conexiones por semana" subtitle="Últimas 12 semanas (semana que empieza el lunes)">
          <StackedChart
            data={perWeek}
            series={[
              { key: "altas", label: "Altas" },
              { key: "conexiones", label: "Wearables conectados" },
            ]}
            kind="int"
            ariaLabel="Altas y conexiones por semana"
          />
        </ChartCard>
        <ChartCard title="Conexiones activas por fuente">
          <BarList items={sources} total={sources.reduce((a, b) => a + b.value, 0)} />
        </ChartCard>
      </div>
    </>
  );
}
