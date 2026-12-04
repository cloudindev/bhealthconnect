import type { Metadata } from "next";
import { IntradayChart } from "@/components/charts/intraday-chart";
import { ChartCard, EmptyState, KpiCard } from "@/components/dashboard/blocks";
import { MetricTrend } from "@/components/dashboard/metric-trend";
import { DashboardPage } from "@/components/dashboard/page";
import { requireUser } from "@/lib/auth/guards";
import { getDashboard, loadIntradayHr, type SearchParams } from "@/lib/analytics/data";
import { kpiFor } from "@/lib/analytics/kpi";
import { fmt, fmtDayLong } from "@/lib/charts/format";

export const metadata: Metadata = { title: "Corazón" };

export default async function HeartPage({ searchParams }: { searchParams: Promise<SearchParams & { day?: string }> }) {
  const profile = await requireUser();
  const sp = await searchParams;
  const d = await getDashboard(profile, sp);
  const day = sp.day && /^\d{4}-\d{2}-\d{2}$/.test(sp.day) ? sp.day : undefined;
  const intraday = await loadIntradayHr(profile.id, d.source, day);
  const hasHeart = d.stat("restingHr").series.length || d.stat("hrvRmssd").series.length;

  return (
    <DashboardPage title="Corazón" notice={d.sampleNotice(["Corazón"])}>
      {!hasHeart && !intraday ? (
        <EmptyState kind="heart" title="Aún no hay datos de corazón">
          La FC en reposo y la HRV llegan con el resumen de sueño o del día de tu wearable.
        </EmptyState>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <KpiCard {...kpiFor(d, "restingHr")} />
            <KpiCard {...kpiFor(d, "hrvRmssd", { label: "HRV" })} />
            <KpiCard {...kpiFor(d, "avgHr")} />
            <KpiCard {...kpiFor(d, "vo2max")} />
          </div>
          <div className="grid gap-6 lg:grid-cols-2">
            <MetricTrend d={d} metric="restingHr" />
            <MetricTrend d={d} metric="hrvRmssd" />
          </div>
          {intraday && (
            <ChartCard
              title="FC a lo largo del día"
              subtitle={`${intraday.date ? fmtDayLong(intraday.date) : ""}${intraday.source ? ` · ${intraday.source}` : ""} · mín. ${fmt("bpm", Math.min(...intraday.points.map((p) => p.bpm)))} · máx. ${fmt("bpm", Math.max(...intraday.points.map((p) => p.bpm)))}`}
              action={
                <form className="flex items-center gap-2 text-sm">
                  {d.source && <input type="hidden" name="source" value={d.source} />}
                  <input type="date" name="day" defaultValue={intraday.date ?? ""} aria-label="Día" className="h-8 rounded-md border bg-input/30 px-2 text-xs [color-scheme:dark]" />
                  <button className="h-8 rounded-md border px-2 text-xs">Ver</button>
                </form>
              }
            >
              <IntradayChart data={intraday.points} />
              <p className="mt-2 text-xs text-muted-foreground">Arrastra los extremos de la barra inferior para hacer zoom.</p>
            </ChartCard>
          )}
        </div>
      )}
    </DashboardPage>
  );
}
