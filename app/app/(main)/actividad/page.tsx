import type { Metadata } from "next";
import { StackedChart } from "@/components/charts/stacked-chart";
import { TableView } from "@/components/charts/table-view";
import { ChartCard, EmptyState, KpiCard } from "@/components/dashboard/blocks";
import { MetricTrend } from "@/components/dashboard/metric-trend";
import { DashboardPage } from "@/components/dashboard/page";
import { requireUser } from "@/lib/auth/guards";
import { getDashboard, type SearchParams } from "@/lib/analytics/data";
import { kpiFor } from "@/lib/analytics/kpi";

export const metadata: Metadata = { title: "Actividad" };

export default async function ActivityPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const profile = await requireUser();
  const d = await getDashboard(profile, await searchParams);
  const intensity = d.dayRows(["moderateMin", "vigorousMin"]);

  return (
    <DashboardPage title="Actividad" notice={d.sampleNotice(["Actividad"])}>
      {!d.stat("steps").series.length && !d.stat("activeMin").series.length ? (
        <EmptyState kind="activity" title="Aún no hay datos de actividad">
          Tus pasos y minutos activos aparecerán tras la próxima sincronización de tu wearable.
        </EmptyState>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
            <KpiCard {...kpiFor(d, "steps")} />
            <KpiCard {...kpiFor(d, "activeMin")} />
            <KpiCard {...kpiFor(d, "kcalActive")} />
            <KpiCard {...kpiFor(d, "vo2max")} />
            <KpiCard {...kpiFor(d, "stressAvg", { label: "Estrés" })} />
          </div>
          <MetricTrend d={d} metric="steps" variant="bar" zero />
          {intensity.length > 0 && (
            <ChartCard title="Minutos por intensidad" subtitle="Moderada y vigorosa, cada día">
              <StackedChart
                data={intensity}
                series={[
                  { key: "moderateMin", label: "Moderada" },
                  { key: "vigorousMin", label: "Vigorosa" },
                ]}
                kind="minutes"
                ariaLabel={`Minutos de intensidad moderada y vigorosa en ${intensity.length} días`}
              />
              <TableView
                rows={intensity}
                columns={[
                  { key: "moderateMin", label: "Moderada", kind: "minutes" },
                  { key: "vigorousMin", label: "Vigorosa", kind: "minutes" },
                ]}
              />
            </ChartCard>
          )}
          <div className="grid gap-6 lg:grid-cols-2">
            <MetricTrend d={d} metric="kcalTotal" />
            <MetricTrend d={d} metric="vo2max" />
            <MetricTrend d={d} metric="stressAvg" />
            <MetricTrend d={d} metric="distanceM" />
          </div>
        </div>
      )}
    </DashboardPage>
  );
}
