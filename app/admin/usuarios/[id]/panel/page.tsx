import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MultiMetricChart, type MultiSeries } from "@/components/charts/multi-metric";
import { StackedChart } from "@/components/charts/stacked-chart";
import { ChartCard, KpiCard, NoDataYet } from "@/components/dashboard/blocks";
import { DashboardPage } from "@/components/dashboard/page";
import { requireAdmin } from "@/lib/auth/guards";
import { getDashboard, type SearchParams } from "@/lib/analytics/data";
import { kpiFor } from "@/lib/analytics/kpi";
import { METRICS } from "@/lib/analytics/metrics";
import { baseline } from "@/lib/analytics/trends";
import { db } from "@/lib/db";

export const metadata: Metadata = { title: "Panel del usuario (solo lectura)" };

/** Vista de solo lectura del panel de un usuario. Cada acceso queda auditado. */
export default async function UserPanelReadOnly({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<SearchParams> }) {
  const admin = await requireAdmin();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const user = await db.profile.findUnique({ where: { id }, select: { id: true, email: true, fullName: true, timeZone: true } });
  if (!user) notFound();
  await db.auditLog.create({ data: { actorId: admin.id, action: "admin.viewed_dashboard", target: user.id } });
  const d = await getDashboard(user, await searchParams, { rememberSource: false });
  const multi: MultiSeries[] = (["sleepTotalMin", "hrvRmssd", "restingHr", "steps"] as const).map((k) => {
    const all = d.full(k);
    return { key: k, label: METRICS[k]!.label, kind: METRICS[k]!.kind, data: d.inRange(all), baseline: baseline(all).mean };
  });
  const stages = d.dayRows(["sleepDeepMin", "sleepRemMin", "sleepLightMin", "sleepAwakeMin"]);

  return (
    <>
      <p className="mb-4 rounded-xl border border-warn/40 bg-warn/10 px-4 py-2 text-sm text-warn" role="note">
        Vista de solo lectura del panel de {user.email}. Este acceso queda registrado en auditoría.{" "}
        <Link href={`/admin/usuarios/${user.id}`} className="underline">
          Volver a la ficha
        </Link>
      </p>
      <DashboardPage title={user.fullName ?? user.email} notice={d.sampleNotice()}>
        {!d.hasData ? (
          <NoDataYet />
        ) : (
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
              <KpiCard {...kpiFor(d, "sleepTotalMin", { label: "Sueño" })} />
              <KpiCard {...kpiFor(d, "hrvRmssd", { label: "HRV" })} />
              <KpiCard {...kpiFor(d, "restingHr")} />
              <KpiCard {...kpiFor(d, "steps")} />
              <KpiCard {...kpiFor(d, "sleepEfficiency", { label: "Eficiencia" })} />
              <KpiCard {...kpiFor(d, "stressAvg", { label: "Estrés" })} />
            </div>
            <ChartCard title="Evolución" subtitle="Frente a su línea base">
              <MultiMetricChart series={multi} />
            </ChartCard>
            {stages.length > 0 && (
              <ChartCard title="Fases del sueño">
                <StackedChart
                  data={stages}
                  series={[
                    { key: "sleepDeepMin", label: "Profundo" },
                    { key: "sleepRemMin", label: "REM" },
                    { key: "sleepLightMin", label: "Ligero" },
                    { key: "sleepAwakeMin", label: "Despierto" },
                  ]}
                  kind="minutes"
                  ariaLabel="Fases del sueño"
                />
              </ChartCard>
            )}
          </div>
        )}
      </DashboardPage>
    </>
  );
}
