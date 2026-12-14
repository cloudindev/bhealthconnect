import type { Metadata } from "next";
import Link from "next/link";
import { MultiMetricChart, type MultiSeries } from "@/components/charts/multi-metric";
import { ChartCard, NoDataYet } from "@/components/dashboard/blocks";
import { HomeOverview, type OverviewData } from "@/components/dashboard/home-overview";
import { DashboardPage } from "@/components/dashboard/page";
import { BiowIcon } from "@/components/visuals/biow-icon";
import { requireUser } from "@/lib/auth/guards";
import { getDashboard, type SearchParams } from "@/lib/analytics/data";
import { kpiFor } from "@/lib/analytics/kpi";
import { METRICS } from "@/lib/analytics/metrics";
import type { MetricGroup } from "@/lib/analytics/sample";
import type { BodyFigure } from "@/components/dashboard/body-hologram";
import { baseline, comparePeriods, recoveryLabel } from "@/lib/analytics/trends";
import { listBiow } from "@/lib/biow/devices";
import { listConnections } from "@/lib/connections";
import { fmt, fmtDelta } from "@/lib/charts/format";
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
  const multi: MultiSeries[] = (["sleepTotalMin", "hrvRmssd", "restingHr", "steps"] as const).map((k) => {
    const all = d.full(k);
    return { key: k, label: METRICS[k]!.label, kind: METRICS[k]!.kind, data: d.inRange(all), baseline: baseline(all).mean };
  });

  const sample = (...g: MetricGroup[]) => g.some((x) => d.sampleGroups.includes(x));
  const tile = (k: Parameters<typeof kpiFor>[1], href: string, ...g: MetricGroup[]) => {
    const t = kpiFor(d, k, { href });
    return { value: t.value, delta: t.delta ?? null, good: t.good ?? null, hint: t.hint ?? "", href, sample: sample(...g) };
  };
  const last = (k: Parameters<typeof d.full>[0]) => d.full(k).at(-1)?.value ?? null;
  const avg = (k: Parameters<typeof d.stat>[0]) => d.stat(k).cmp.current;

  // Altura, peso e IMC siempre del mismo dispositivo (sus propias medidas): mezclar fuentes
  // podría juntar la altura de una persona con el peso de otra. En la vista combinada se usa
  // el dispositivo con medidas más completas y, a igualdad, más recientes.
  const BODY = ["heightCm", "weightKg", "bmi"] as const;
  const bodySource =
    d.source ??
    d.sources
      .map((s) => {
        const pts = BODY.map((k) => d.fullFrom(k, s).at(-1)).filter((p) => p !== undefined);
        return { s, n: pts.length, date: pts.map((p) => p.date).sort().at(-1) ?? "" };
      })
      .filter((c) => c.n > 0)
      .sort((a, b) => b.n - a.n || b.date.localeCompare(a.date))[0]?.s ??
    null;
  const bodyLast = (k: (typeof BODY)[number]) => (bodySource && !d.source ? (d.fullFrom(k, bodySource).at(-1)?.value ?? null) : last(k));
  const weightKg = bodyLast("weightKg");
  const bmi = bodyLast("bmi") ?? (weightKg && bodyLast("heightCm") ? weightKg / (bodyLast("heightCm")! / 100) ** 2 : null);
  const heightCm = bodyLast("heightCm") ?? (weightKg && bmi ? Math.sqrt(weightKg / bmi) * 100 : null);
  const hrSeries = d.stat("restingHr").series.map((p) => p.value);
  const hrvStat = d.stat("hrvRmssd");
  const DAY = ["D", "L", "M", "X", "J", "V", "S"];
  const overview: OverviewData = {
    figure: (profile.bodyFigure as BodyFigure) ?? null,
    body: { source: d.source ? null : bodySource, heightCm, weightKg, bmi, height: fmt("cm", heightCm), weight: fmt("kg", weightKg), bmiText: fmt("dec1", bmi), sample: sample("Cuerpo") },
    sleep: {
      ...tile("sleepTotalMin", "/app/sueno", "Sueño"),
      avgMin: avg("sleepTotalMin"),
      goalMin: 480,
      stages: (
        [
          ["sleepDeepMin", "Profundo", "var(--m-deep)"],
          ["sleepRemMin", "REM", "var(--m-rem)"],
          ["sleepLightMin", "Ligero", "var(--m-light)"],
          ["sleepAwakeMin", "Despierto", "var(--m-awake)"],
        ] as const
      )
        .map(([key, label, color]) => ({ key, label, color, min: avg(key) ?? 0, text: fmt("minutes", avg(key)) }))
        .filter((s) => s.min > 0),
    },
    hr: { ...tile("restingHr", "/app/corazon", "Corazón"), avg: avg("restingHr"), min: hrSeries.length ? Math.min(...hrSeries) : null, max: hrSeries.length ? Math.max(...hrSeries) : null },
    hrv: { ...tile("hrvRmssd", "/app/corazon", "Corazón"), series: hrvStat.series.map((p) => p.value), base: hrvStat.base.mean, baseText: fmt("ms", hrvStat.base.mean) },
    steps: {
      ...tile("steps", "/app/actividad", "Actividad"),
      avg: avg("steps"),
      goal: 10000,
      last: d.stat("steps").series.slice(-7).map((p) => ({ label: DAY[new Date(`${p.date}T12:00:00Z`).getUTCDay()], value: p.value })),
    },
    recovery: {
      value: recCmp.current !== null ? String(Math.round(recCmp.current)) : "—",
      delta: recCmp.delta !== null ? fmtDelta("score", recCmp.delta) : null,
      good: recCmp.delta === null || Math.abs(recCmp.delta) < 0.5 ? null : recCmp.delta > 0,
      hint: recCmp.current !== null ? "" : "Recogiendo tu línea base",
      href: "/app/evolucion",
      sample: sample("Sueño", "Corazón"),
      score: recCmp.current,
      label: recCmp.current !== null ? recoveryLabel(recCmp.current) : "Recogiendo tu línea base",
    },
    stress: { ...tile("stressAvg", "/app/actividad", "Actividad"), avg: avg("stressAvg") },
  };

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
          <HomeOverview data={overview} />
          <p className="text-xs text-muted-foreground">
            Medias de {d.range.label.toLowerCase()} {d.source ? `de ${d.source}` : "(vista combinada)"} frente al periodo anterior.
          </p>

          <ChartCard title="Tu evolución" subtitle="Cada métrica frente a tu propia línea base">
            <MultiMetricChart series={multi} />
          </ChartCard>
        </div>
      )}

      <section aria-label="Mi biow" className="mt-6 flex items-center gap-5 rounded-3xl border bg-card p-5">
        <BiowIcon className="size-14" stroke={9} active={biows.some((b) => b.status === "ACTIVE")} />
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
