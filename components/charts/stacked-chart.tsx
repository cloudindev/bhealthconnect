"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { fmt, fmtDay, fmtDayLong, type FormatKind } from "@/lib/charts/format";
import { AXIS_TEXT, GRID, SERIES_COLORS, SURFACE } from "@/lib/charts/theme";
import { Legend, TooltipBox } from "./chart-tooltip";

/** Columnas apiladas por día (fases de sueño, minutos por intensidad). Colores en orden fijo. */
export function StackedChart({
  data,
  series,
  kind,
  height = 240,
  ariaLabel,
}: {
  data: Array<Record<string, number | string>>;
  series: Array<{ key: string; label: string }>;
  kind: FormatKind;
  height?: number;
  ariaLabel: string;
}) {
  const color = (i: number) => SERIES_COLORS[i % SERIES_COLORS.length];
  return (
    <div>
      <Legend items={series.map((s, i) => ({ color: color(i), label: s.label }))} />
      <div style={{ height }} role="img" aria-label={ariaLabel}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
            <CartesianGrid vertical={false} stroke={GRID} />
            <XAxis dataKey="date" tickFormatter={fmtDay} tick={{ fill: AXIS_TEXT, fontSize: 11 }} axisLine={{ stroke: GRID }} tickLine={false} minTickGap={28} />
            <YAxis width={52} tickFormatter={(v: number) => (kind === "minutes" && v >= 120 ? `${Math.round(v / 60)} h` : fmt("int", v))} tick={{ fill: AXIS_TEXT, fontSize: 11 }} axisLine={false} tickLine={false} />
            <Tooltip
              cursor={{ fill: "rgba(255,255,255,0.04)" }}
              content={({ active, payload }) => {
                const r = active && payload?.[0] ? (payload[0].payload as Record<string, number | string>) : null;
                if (!r) return null;
                const total = series.reduce((a, s) => a + (typeof r[s.key] === "number" ? (r[s.key] as number) : 0), 0);
                return (
                  <TooltipBox
                    title={fmtDayLong(String(r.date))}
                    rows={[
                      ...[...series].reverse().map((s) => ({ color: color(series.indexOf(s)), label: s.label, value: fmt(kind, r[s.key] as number) })),
                      { label: "Total", value: fmt(kind === "minutes" ? "hm" : kind, total) },
                    ]}
                  />
                );
              }}
            />
            {series.map((s, i) => (
              <Bar
                key={s.key}
                dataKey={s.key}
                stackId="a"
                fill={color(i)}
                stroke={SURFACE}
                strokeWidth={1}
                maxBarSize={24}
                radius={i === series.length - 1 ? [4, 4, 0, 0] : 0}
                isAnimationActive={false}
              />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
