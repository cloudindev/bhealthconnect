import type { Metadata } from "next";
import { StackedChart } from "@/components/charts/stacked-chart";
import { TableView } from "@/components/charts/table-view";
import { TrendChart } from "@/components/charts/trend-chart";
import { ChartCard, EmptyState, KpiCard } from "@/components/dashboard/blocks";
import { MetricTrend } from "@/components/dashboard/metric-trend";
import { DashboardPage } from "@/components/dashboard/page";
import { requireUser } from "@/lib/auth/guards";
import { getDashboard, type SearchParams } from "@/lib/analytics/data";
import { kpiFor } from "@/lib/analytics/kpi";
import { fmt } from "@/lib/charts/format";

export const metadata: Metadata = { title: "Sueño" };

const STAGES = [
  { key: "sleepDeepMin", label: "Profundo" },
  { key: "sleepRemMin", label: "REM" },
  { key: "sleepLightMin", label: "Ligero" },
  { key: "sleepAwakeMin", label: "Despierto" },
] as const;

export default async function SleepPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const profile = await requireUser();
  const d = await getDashboard(profile, await searchParams);
  const stages = d.dayRows(STAGES.map((s) => s.key));
  const bed = d.clock("sleepStart");
  const wake = d.clock("sleepEnd");
  const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);

  return (
    <DashboardPage title="Sueño" notice={d.sampleNotice(["Sueño"])}>
      {!d.stat("sleepTotalMin").series.length ? (
        <EmptyState kind="sleep" title="Tus primeros datos de sueño llegarán tras la primera noche">
          Duerme con tu wearable puesto y sincronízalo por la mañana.
        </EmptyState>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
            <KpiCard {...kpiFor(d, "sleepTotalMin", { label: "Duración" })} />
            <KpiCard {...kpiFor(d, "sleepEfficiency", { label: "Eficiencia" })} />
            <KpiCard {...kpiFor(d, "sleepDeepMin", { label: "Profundo" })} />
            <KpiCard {...kpiFor(d, "sleepRemMin", { label: "REM" })} />
            <KpiCard {...kpiFor(d, "sleepLatencyMin", { label: "En dormirte" })} />
          </div>
          <ChartCard title="Fases del sueño" subtitle="Minutos por fase cada noche">
            <StackedChart data={stages} series={STAGES.map((s) => ({ key: s.key, label: s.label }))} kind="minutes" ariaLabel={`Fases del sueño en ${stages.length} noches`} />
            <TableView rows={stages} columns={STAGES.map((s) => ({ key: s.key, label: s.label, kind: "minutes" as const }))} />
          </ChartCard>
          <div className="grid gap-6 lg:grid-cols-2">
            <MetricTrend d={d} metric="sleepTotalMin" />
            <MetricTrend d={d} metric="sleepEfficiency" />
          </div>
          {(bed.length > 0 || wake.length > 0) && (
            <div className="grid gap-6 lg:grid-cols-2">
              {bed.length > 0 && (
                <ChartCard title="Hora de acostarte" subtitle={`Media ${fmt("clock", avg(bed.map((p) => p.value)))}`}>
                  <TrendChart data={bed} kind="clock" label="Hora de acostarte" />
                  <TableView rows={bed.map((p) => ({ date: p.date, v: p.value }))} columns={[{ key: "v", label: "Hora", kind: "clock" }]} />
                </ChartCard>
              )}
              {wake.length > 0 && (
                <ChartCard title="Hora de levantarte" subtitle={`Media ${fmt("clock", avg(wake.map((p) => p.value)))}`}>
                  <TrendChart data={wake} kind="clock" label="Hora de levantarte" />
                  <TableView rows={wake.map((p) => ({ date: p.date, v: p.value }))} columns={[{ key: "v", label: "Hora", kind: "clock" }]} />
                </ChartCard>
              )}
            </div>
          )}
          <div className="grid gap-6 lg:grid-cols-2">
            <MetricTrend d={d} metric="spo2Avg" title="SpO₂ durante el sueño" />
            <MetricTrend d={d} metric="respRate" title="Respiración (rpm)" />
          </div>
        </div>
      )}
    </DashboardPage>
  );
}
