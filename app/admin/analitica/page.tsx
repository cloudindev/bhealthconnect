import type { Metadata } from "next";
import { TrendChart } from "@/components/charts/trend-chart";
import { BarList, Stat } from "@/components/admin/stat";
import { PageHeader } from "@/components/admin/page-header";
import { ChartCard } from "@/components/dashboard/blocks";
import { requireAdmin } from "@/lib/auth/guards";
import { cohortAnalytics, MIN_COHORT } from "@/lib/analytics/cohort";
import { db } from "@/lib/db";

export const metadata: Metadata = { title: "Analítica agregada" };

export default async function CohortPage() {
  const admin = await requireAdmin();
  const c = await cohortAnalytics();
  await db.auditLog.create({ data: { actorId: admin.id, action: "admin.viewed_cohort", meta: { n: c.n } } });
  return (
    <>
      <PageHeader title="Analítica agregada" description="Solo usuarios con consentimiento de uso anonimizado y agregado. Nunca datos individuales." />
      {!c.enough ? (
        <p className="rounded-2xl border border-dashed p-10 text-center text-sm text-muted-foreground">
          La cohorte con consentimiento tiene {c.n} {c.n === 1 ? "persona" : "personas"}. Mostramos agregados a partir de {MIN_COHORT} para evitar la reidentificación.
        </p>
      ) : (
        <div className="space-y-6">
          <div className="grid gap-3 sm:grid-cols-3">
            <Stat label="Personas en la cohorte" value={c.n} />
            <Stat label="Cobertura de sueño (30 d)" value={`${Math.round(c.coverage * 100)} %`} hint="Noches con datos sobre el total posible" />
            <Stat label="Conexiones activas" value={c.bySource.reduce((a, b) => a + b.value, 0)} />
          </div>
          <ChartCard title="Conectados por fuente">
            <BarList items={c.bySource} total={c.bySource.reduce((a, b) => a + b.value, 0)} />
          </ChartCard>
          <div className="grid gap-6 lg:grid-cols-2">
            <ChartCard title="Sueño medio de la cohorte" subtitle="Media semanal (semanas con suficientes personas)">
              <TrendChart data={c.weekly.flatMap((w) => (w.sleep != null ? [{ date: w.date, value: w.sleep }] : []))} kind="hm" label="Sueño medio" />
            </ChartCard>
            <ChartCard title="HRV media de la cohorte" subtitle="Media semanal">
              <TrendChart data={c.weekly.flatMap((w) => (w.hrv != null ? [{ date: w.date, value: w.hrv }] : []))} kind="ms" label="HRV media" />
            </ChartCard>
          </div>
        </div>
      )}
    </>
  );
}
