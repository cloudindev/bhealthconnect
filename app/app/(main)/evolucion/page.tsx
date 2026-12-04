import type { Metadata } from "next";
import { TableView } from "@/components/charts/table-view";
import { TrendChart } from "@/components/charts/trend-chart";
import { ChartCard, KpiCard, NoDataYet } from "@/components/dashboard/blocks";
import { DashboardPage } from "@/components/dashboard/page";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { requireUser } from "@/lib/auth/guards";
import { getDashboard, type SearchParams } from "@/lib/analytics/data";
import { goodness, METRICS } from "@/lib/analytics/metrics";
import { baseline, comparePeriods, describeTrend, linearSlope, RECOVERY_WEIGHTS_V1, recoveryLabel } from "@/lib/analytics/trends";
import { fmt, fmtDelta } from "@/lib/charts/format";
import type { NumericMetricKey } from "@/lib/rook/normalize";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Evolución" };

const COMPARE: NumericMetricKey[] = ["hrvRmssd", "restingHr", "sleepTotalMin", "sleepEfficiency", "sleepDeepMin", "stressAvg", "steps", "vo2max"];
const TREND = { sube: "↗ Sube", baja: "↘ Baja", estable: "→ Estable" } as const;

export default async function EvolutionPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const profile = await requireUser();
  const d = await getDashboard(profile, await searchParams);
  if (!d.hasData)
    return (
      <DashboardPage title="Evolución" notice={d.sampleNotice()}>
        <NoDataYet />
      </DashboardPage>
    );

  const rec = d.recovery();
  const recRange = d.inRange(rec);
  const recCmp = comparePeriods(rec, d.range.from, d.range.to);
  const recBase = baseline(rec);
  const latest = recRange.at(-1);

  return (
    <DashboardPage title="Evolución" notice={d.sampleNotice()}>
      <div className="space-y-6">
        <div className="grid gap-3 sm:grid-cols-3">
          <KpiCard label="Índice de recuperación (último día)" value={latest ? String(latest.value) : "—"} hint={latest ? recoveryLabel(latest.value) : "Recogiendo línea base"} />
          <KpiCard
            label={`Media ${d.range.label.toLowerCase()}`}
            value={recCmp.current !== null ? String(Math.round(recCmp.current)) : "—"}
            delta={recCmp.delta !== null ? fmtDelta("score", recCmp.delta) : null}
            good={recCmp.delta === null || Math.abs(recCmp.delta) < 0.5 ? null : recCmp.delta > 0}
          />
          <KpiCard label="Días con índice" value={String(recCmp.daysCurrent)} hint={`de ${d.range.days} del periodo`} />
        </div>

        <ChartCard
          title="Índice de recuperación"
          subtitle={`0–100 · 50 = tu habitual. Combina HRV (${RECOVERY_WEIGHTS_V1.hrv * 100} %), FC en reposo (${RECOVERY_WEIGHTS_V1.restingHr * 100} %), eficiencia del sueño (${RECOVERY_WEIGHTS_V1.sleepEfficiency * 100} %) y estrés (${RECOVERY_WEIGHTS_V1.stress * 100} %) frente a tu línea base.`}
        >
          {recRange.length ? (
            <>
              <TrendChart data={recRange} kind="score" label="Índice" baseline={recBase.ready ? { mean: recBase.mean, sd: recBase.sd } : null} />
              <TableView rows={recRange.map((p) => ({ date: p.date, v: p.value }))} columns={[{ key: "v", label: "Índice", kind: "score" }]} />
            </>
          ) : (
            <p className="py-10 text-center text-sm text-muted-foreground">Recogiendo tu línea base (mínimo 7 días de HRV o FC en reposo).</p>
          )}
        </ChartCard>

        <ChartCard title="Comparativa de periodos" subtitle={`${d.range.label} frente a los ${d.range.days} días anteriores · tendencia por regresión lineal en el periodo`}>
          <div className="-mx-2 overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Métrica</TableHead>
                  <TableHead>Línea base</TableHead>
                  <TableHead className="text-right">Actual</TableHead>
                  <TableHead className="text-right">Anterior</TableHead>
                  <TableHead className="text-right">Cambio</TableHead>
                  <TableHead className="text-right">Días</TableHead>
                  <TableHead>Tendencia</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {COMPARE.map((m) => {
                  const meta = METRICS[m]!;
                  const { series, cmp, base } = d.stat(m);
                  if (!cmp.daysCurrent && !cmp.daysPrevious) return null;
                  const g = goodness(meta.better, cmp.delta);
                  const trend = describeTrend(linearSlope(series), d.range.days, base.sd);
                  return (
                    <TableRow key={m}>
                      <TableCell className="font-medium">{meta.label}</TableCell>
                      <TableCell className="text-sm text-muted-foreground tabular-nums">
                        {base.ready ? `${fmt(meta.kind, base.mean)} ± ${fmt(meta.kind === "hm" ? "minutes" : meta.kind, base.sd)}` : `Recogiendo (${base.n}/7)`}
                      </TableCell>
                      <TableCell className="text-right font-mono tabular-nums">{fmt(meta.kind, cmp.current)}</TableCell>
                      <TableCell className="text-right font-mono tabular-nums text-muted-foreground">{fmt(meta.kind, cmp.previous)}</TableCell>
                      <TableCell className={cn("text-right font-mono tabular-nums", g === true ? "text-brand" : g === false ? "text-warn" : "text-muted-foreground")}>
                        {fmtDelta(meta.kind, cmp.delta) || "—"}
                        {cmp.deltaPct !== null && <span className="ml-1 text-xs opacity-70">({cmp.deltaPct > 0 ? "+" : ""}{Math.round(cmp.deltaPct)} %)</span>}
                      </TableCell>
                      <TableCell className="text-right text-sm tabular-nums text-muted-foreground">
                        {cmp.daysCurrent}/{cmp.daysPrevious}
                      </TableCell>
                      <TableCell className="text-sm">{trend ? TREND[trend] : "—"}</TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
          <p className="mt-3 text-xs text-muted-foreground">
            Línea base: media ± desviación de tus primeros 14 días con datos. «Estable» significa que el cambio en el periodo es menor que media desviación habitual. Descriptivo, no diagnóstico.
          </p>
        </ChartCard>
      </div>
    </DashboardPage>
  );
}
