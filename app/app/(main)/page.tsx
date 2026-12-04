import type { Metadata } from "next";
import Link from "next/link";
import { MultiMetricChart, type MultiSeries } from "@/components/charts/multi-metric";
import { ChartCard, KpiCard, NoDataYet } from "@/components/dashboard/blocks";
import { DashboardPage } from "@/components/dashboard/page";
import { BiowDevice } from "@/components/visuals/biow-device";
import { requireUser } from "@/lib/auth/guards";
import { getDashboard, type SearchParams } from "@/lib/analytics/data";
import { kpiFor } from "@/lib/analytics/kpi";
import { METRICS } from "@/lib/analytics/metrics";
import { baseline, comparePeriods, recoveryLabel } from "@/lib/analytics/trends";
import { listBiow } from "@/lib/biow/devices";
import { listConnections } from "@/lib/connections";
import { fmtDelta } from "@/lib/charts/format";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Inicio" };

const STATUS_DOT: Record<string, string> = { CONNECTED: "bg-brand", PENDING: "bg-warn", STALLED: "bg-warn", PERMISSION_FAILED: "bg-danger", DISCONNECTED: "bg-muted-foreground" };
const STATUS_LABEL: Record<string, string> = { CONNECTED: "Sincronizando", PENDING: "Pendiente", STALLED: "Sin datos recientes", PERMISSION_FAILED: "Revisa los permisos", DISCONNECTED: "Desconectado" };

function ago(d: Date | null) {
  if (!d) return "sin datos aún";
  const h = Math.round((Date.now() - d.getTime()) / 3_600_000);
  return h < 1 ? "hace un momento" : h < 24 ? `hace ${h} h` : `hace ${Math.round(h / 24)} d`;
}

export default async function AppHome({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const profile = await requireUser();
  const [d, connections, biows] = await Promise.all([getDashboard(profile, await searchParams), listConnections(profile.id), listBiow(profile.id)]);
  const name = profile.fullName?.split(" ")[0] ?? "";
  const live = connections.filter((c) => c.status !== "DISCONNECTED");

  const rec = d.recovery();
  const recCmp = comparePeriods(rec, d.range.from, d.range.to);
  const recSeries = d.inRange(rec);
  const multi: MultiSeries[] = (["sleepTotalMin", "hrvRmssd", "restingHr", "steps"] as const).map((k) => {
    const all = d.full(k);
    return { key: k, label: METRICS[k]!.label, kind: METRICS[k]!.kind, data: d.inRange(all), baseline: baseline(all).mean };
  });

  return (
    <DashboardPage title={name ? `Hola, ${name}` : "Hola"} notice={d.sampleNotice()}>
      <section aria-label="Estado de sincronización" className="-mt-4 mb-8 flex flex-wrap gap-2">
        {live.map((c) => (
          <Link key={c.id} href="/app/dispositivos" className="inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs text-muted-foreground hover:text-foreground">
            <span className="relative flex size-2">
              {c.status === "CONNECTED" && <span className="absolute inline-flex size-full rounded-full bg-brand opacity-60 motion-safe:animate-ping" />}
              <span className={cn("relative inline-flex size-2 rounded-full", STATUS_DOT[c.status])} />
            </span>
            <span className="text-foreground">{c.nickname || c.dataSource}</span> · {STATUS_LABEL[c.status]} · {ago(c.lastDataAt)}
          </Link>
        ))}
        {!live.length && (
          <Link href="/app/dispositivos" className="rounded-full border border-dashed px-3 py-1.5 text-xs text-brand">
            + Conectar un wearable
          </Link>
        )}
      </section>

      {!d.hasData ? (
        <NoDataYet />
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
            <KpiCard {...kpiFor(d, "sleepTotalMin", { label: "Sueño", href: "/app/sueno" })} />
            <KpiCard {...kpiFor(d, "hrvRmssd", { label: "HRV", href: "/app/corazon" })} />
            <KpiCard {...kpiFor(d, "restingHr", { href: "/app/corazon" })} />
            <KpiCard {...kpiFor(d, "steps", { href: "/app/actividad" })} />
            <KpiCard
              label="Recuperación"
              value={recCmp.current !== null ? String(Math.round(recCmp.current)) : "—"}
              delta={recCmp.delta !== null ? fmtDelta("score", recCmp.delta) : null}
              good={recCmp.delta === null || Math.abs(recCmp.delta) < 0.5 ? null : recCmp.delta > 0}
              hint={recCmp.current !== null ? recoveryLabel(recCmp.current) : "Recogiendo línea base"}
              spark={recSeries.map((p) => p.value)}
              href="/app/evolucion"
            />
            <KpiCard {...kpiFor(d, "stressAvg", { label: "Estrés", href: "/app/actividad" })} />
          </div>
          <p className="text-xs text-muted-foreground">
            Medias de {d.range.label.toLowerCase()} {d.source ? `de ${d.source}` : "(vista combinada)"} frente al periodo anterior.
          </p>

          <ChartCard title="Tu evolución" subtitle="Cada métrica frente a tu propia línea base">
            <MultiMetricChart series={multi} />
          </ChartCard>
        </div>
      )}

      <section aria-label="Mi biow" className="mt-6 flex items-center gap-5 rounded-3xl border bg-card p-5">
        <BiowDevice className="w-14 shrink-0" active={biows.some((b) => b.status === "ACTIVE")} />
        <div className="flex-1">
          <p className="font-medium">Mi biow</p>
          <p className="text-sm text-muted-foreground">
            {biows.length
              ? `${biows.map((b) => b.nickname || b.serialNumber).join(", ")} · Pronto podrás ver cómo tu biow influye en tu descanso y recuperación.`
              : "Vincula tu biow con su número de serie."}
          </p>
        </div>
        <Link href={biows.length ? "/app/dispositivos" : "/app/dispositivos?biow=new"} className="text-sm text-brand hover:underline">
          {biows.length ? "Ver" : "Vincular"}
        </Link>
      </section>
    </DashboardPage>
  );
}
