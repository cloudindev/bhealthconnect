import type { Metadata } from "next";
import { EmptyState, KpiCard } from "@/components/dashboard/blocks";
import { MetricTrend } from "@/components/dashboard/metric-trend";
import { DashboardPage } from "@/components/dashboard/page";
import { requireUser } from "@/lib/auth/guards";
import { getDashboard, type SearchParams } from "@/lib/analytics/data";
import { kpiFor } from "@/lib/analytics/kpi";
import type { NumericMetricKey } from "@/lib/rook/normalize";

export const metadata: Metadata = { title: "Cuerpo" };

const BODY: NumericMetricKey[] = ["weightKg", "bmi", "musclePct", "waterPct", "skinTempC", "bpSys", "bpDia", "glucoseAvg"];

export default async function BodyPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const profile = await requireUser();
  const d = await getDashboard(profile, await searchParams);
  const present = BODY.filter((m) => d.stat(m).series.length);

  return (
    <DashboardPage title="Cuerpo" notice={d.sampleNotice(["Cuerpo"])}>
      {!present.length ? (
        <EmptyState kind="heart" title="Sin datos corporales en este periodo">
          Peso, composición, temperatura, tensión o glucosa aparecerán si tu báscula, reloj o app los registran.
        </EmptyState>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {present.slice(0, 4).map((m) => (
              <KpiCard key={m} {...kpiFor(d, m)} />
            ))}
          </div>
          <div className="grid gap-6 lg:grid-cols-2">
            {present.map((m) => (
              <MetricTrend key={m} d={d} metric={m} />
            ))}
          </div>
        </div>
      )}
    </DashboardPage>
  );
}
