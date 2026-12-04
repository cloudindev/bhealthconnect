import { TableView } from "@/components/charts/table-view";
import { TrendChart } from "@/components/charts/trend-chart";
import type { Dashboard } from "@/lib/analytics/data";
import { METRICS } from "@/lib/analytics/metrics";
import { describeTrend, linearSlope } from "@/lib/analytics/trends";
import { fmt } from "@/lib/charts/format";
import type { NumericMetricKey } from "@/lib/rook/normalize";
import { ChartCard } from "./blocks";

const WORD = { sube: "tendencia al alza", baja: "tendencia a la baja", estable: "estable" } as const;

/** Tarjeta con la serie de una métrica (o nada si no hay datos en el rango y `hideEmpty`). */
export function MetricTrend({ d, metric, variant, zero, subtitle, hideEmpty = true, title }: { d: Dashboard; metric: NumericMetricKey; variant?: "line" | "bar"; zero?: boolean; subtitle?: string; hideEmpty?: boolean; title?: string }) {
  const meta = METRICS[metric]!;
  const { series, cmp, base } = d.stat(metric);
  if (!series.length && hideEmpty) return null;
  const trend = describeTrend(linearSlope(series), d.range.days, base.sd);
  const sub =
    subtitle ??
    [cmp.current !== null ? `Media ${fmt(meta.kind, cmp.current)}` : null, base.ready ? `tu habitual ${fmt(meta.kind, base.mean)}` : "recogiendo línea base", trend ? WORD[trend] : null].filter(Boolean).join(" · ");
  return (
    <ChartCard title={title ?? meta.label} subtitle={sub}>
      {series.length ? (
        <>
          <TrendChart data={series} kind={meta.kind} label={meta.label} baseline={base.ready ? { mean: base.mean, sd: base.sd } : null} variant={variant} zero={zero} />
          <TableView rows={series.map((p) => ({ date: p.date, v: p.value }))} columns={[{ key: "v", label: meta.label, kind: meta.kind }]} />
        </>
      ) : (
        <p className="py-10 text-center text-sm text-muted-foreground">Sin datos en este periodo.</p>
      )}
    </ChartCard>
  );
}
