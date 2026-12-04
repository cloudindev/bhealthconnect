"use client";

import { useState } from "react";
import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { movingAverage, type Point } from "@/lib/analytics/trends";
import { fmt, fmtDay, fmtDayLong, type FormatKind } from "@/lib/charts/format";
import { AXIS_TEXT, GRID, SERIES_COLORS } from "@/lib/charts/theme";
import { cn } from "@/lib/utils";
import { TooltipBox } from "./chart-tooltip";

export type MultiSeries = { key: string; label: string; kind: FormatKind; data: Point[]; baseline: number | null };

/**
 * Varias métricas en un mismo eje, indexadas a tu línea base (100 = tu habitual) y
 * suavizadas a 7 días: nunca un segundo eje. El color va con la métrica, no con su posición.
 */
export function MultiMetricChart({ series, height = 280 }: { series: MultiSeries[]; height?: number }) {
  const usable = series.filter((s) => s.baseline && s.data.length);
  const [on, setOn] = useState<string[]>(usable.slice(0, 3).map((s) => s.key));
  const colorOf = (key: string) => SERIES_COLORS[series.findIndex((s) => s.key === key) % SERIES_COLORS.length];

  const byDate = new Map<string, Record<string, number | string | null>>();
  for (const s of usable) {
    const raw = new Map(s.data.map((p) => [p.date, p.value]));
    for (const p of movingAverage(s.data, 7)) {
      const row = byDate.get(p.date) ?? { date: p.date };
      row[s.key] = p.avg !== null ? (p.avg / s.baseline!) * 100 : null;
      row[`${s.key}__raw`] = raw.get(p.date) ?? null;
      byDate.set(p.date, row);
    }
  }
  const rows = [...byDate.values()].sort((a, b) => String(a.date).localeCompare(String(b.date)));
  if (!usable.length) return <p className="py-10 text-center text-sm text-muted-foreground">Recogiendo tu línea base: vuelve en unos días.</p>;

  return (
    <div>
      <div className="mb-3 flex flex-wrap gap-2" role="group" aria-label="Métricas visibles">
        {usable.map((s) => {
          const active = on.includes(s.key);
          return (
            <button
              key={s.key}
              type="button"
              aria-pressed={active}
              onClick={() => setOn((o) => (active ? o.filter((k) => k !== s.key) : o.length >= 4 ? o : [...o, s.key]))}
              className={cn("flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs transition-colors", active ? "border-border bg-surface-2 text-foreground" : "text-muted-foreground hover:text-foreground")}
            >
              <span aria-hidden className="h-0.5 w-3 rounded" style={{ background: colorOf(s.key), opacity: active ? 1 : 0.4 }} />
              {s.label}
            </button>
          );
        })}
      </div>
      <div style={{ height }} role="img" aria-label="Evolución de varias métricas respecto a tu línea base (100 = tu habitual), media de 7 días">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={rows} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
            <CartesianGrid vertical={false} stroke={GRID} />
            <ReferenceLine y={100} stroke={AXIS_TEXT} strokeOpacity={0.5} label={{ value: "Tu habitual", position: "insideTopLeft", fill: AXIS_TEXT, fontSize: 11 }} />
            <XAxis dataKey="date" tickFormatter={fmtDay} tick={{ fill: AXIS_TEXT, fontSize: 11 }} axisLine={{ stroke: GRID }} tickLine={false} minTickGap={28} />
            <YAxis width={44} domain={["auto", "auto"]} tickFormatter={(v: number) => `${Math.round(v)}`} tick={{ fill: AXIS_TEXT, fontSize: 11 }} axisLine={false} tickLine={false} />
            <Tooltip
              cursor={{ stroke: AXIS_TEXT, strokeOpacity: 0.4 }}
              content={({ active, payload }) => {
                const r = active && payload?.[0] ? (payload[0].payload as Record<string, number | string | null>) : null;
                if (!r) return null;
                return (
                  <TooltipBox
                    title={fmtDayLong(String(r.date))}
                    rows={usable
                      .filter((s) => on.includes(s.key))
                      .map((s) => ({ color: colorOf(s.key), label: s.label, value: `${fmt(s.kind, r[`${s.key}__raw`] as number | null)} · ${r[s.key] != null ? Math.round(r[s.key] as number) : "—"}` }))}
                  />
                );
              }}
            />
            {usable
              .filter((s) => on.includes(s.key))
              .map((s) => (
                <Line key={s.key} dataKey={s.key} stroke={colorOf(s.key)} strokeWidth={2} dot={false} activeDot={{ r: 4, stroke: "var(--surface)", strokeWidth: 2 }} connectNulls isAnimationActive={false} />
              ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
      <p className="mt-2 text-xs text-muted-foreground">Índice 100 = tu media de los primeros 14 días. En el tooltip: valor del día · índice de la media 7 días.</p>
    </div>
  );
}
