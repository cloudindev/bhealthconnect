import "server-only";
import type { NumericMetricKey } from "@/lib/rook/normalize";
import { fmt, fmtDelta } from "@/lib/charts/format";
import type { KpiProps } from "@/components/dashboard/blocks";
import type { Dashboard } from "./data";
import { goodness, METRICS } from "./metrics";

/** Tarjeta KPI de una métrica: media del periodo, delta vs periodo anterior y sparkline. */
export function kpiFor(d: Dashboard, metric: NumericMetricKey, opts: { label?: string; href?: string } = {}): KpiProps {
  const meta = METRICS[metric]!;
  const { series, cmp } = d.stat(metric);
  return {
    label: opts.label ?? meta.label,
    value: fmt(meta.kind, cmp.current),
    delta: cmp.delta !== null ? fmtDelta(meta.kind, cmp.delta) : null,
    good: goodness(meta.better, cmp.delta),
    spark: series.map((p) => p.value),
    hint: cmp.daysCurrent ? `${cmp.daysCurrent} días con datos` : "Sin datos en este periodo",
    href: opts.href,
  };
}
