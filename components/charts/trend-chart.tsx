"use client";

import { Bar, CartesianGrid, ComposedChart, Line, ReferenceArea, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { movingAverage, type Point } from "@/lib/analytics/trends";
import { fmt, fmtDay, fmtDayLong, type FormatKind } from "@/lib/charts/format";
import { AXIS_TEXT, BRAND, GRID } from "@/lib/charts/theme";
import { Legend, TooltipBox } from "./chart-tooltip";

type Row = { date: string; value: number; avg: number | null };

/**
 * Serie diaria de una métrica: valores del día (puntos o columnas) + media móvil 7 días
 * + banda de la línea base personal (media ± 1 desviación).
 */
export function TrendChart({
  data,
  kind,
  label,
  baseline,
  variant = "line",
  height = 240,
  zero = false,
}: {
  data: Point[];
  kind: FormatKind;
  label: string;
  baseline?: { mean: number | null; sd: number | null } | null;
  variant?: "line" | "bar";
  height?: number;
  zero?: boolean;
}) {
  const rows: Row[] = movingAverage(data, 7);
  const band = baseline?.mean != null && baseline.sd != null ? { y1: baseline.mean - baseline.sd, y2: baseline.mean + baseline.sd } : null;
  const decimals = kind === "kg" || kind === "temp" || kind === "dec1" || kind === "km";
  const tick = (v: number) =>
    kind === "steps" && v >= 1000
      ? `${(v / 1000).toLocaleString("es-ES", { maximumFractionDigits: 1 })} k`
      : kind === "hm"
        ? `${Math.floor(v / 60)}:${String(Math.round(v % 60)).padStart(2, "0")}`
        : kind === "clock"
          ? fmt("clock", v)
          : kind === "km"
            ? fmt("dec1", v / 1000)
            : fmt(decimals ? "dec1" : "int", v);
  return (
    <div>
      <Legend
        items={[
          { color: BRAND, label: variant === "bar" ? label : `${label} (día)`, style: variant === "bar" ? "block" : "dot" },
          { color: BRAND, label: "Media 7 días", style: "line" },
          ...(band ? [{ color: "rgba(61,219,184,0.25)", label: "Tu rango habitual", style: "block" as const }] : []),
        ]}
      />
      <div style={{ height }} role="img" aria-label={`${label}: ${rows.length} días. Última media 7 días ${fmt(kind, rows.at(-1)?.avg)}.`}>
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={rows} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
            <CartesianGrid vertical={false} stroke={GRID} />
            {band && <ReferenceArea y1={band.y1} y2={band.y2} fill={BRAND} fillOpacity={0.07} stroke="none" ifOverflow="extendDomain" />}
            {band && baseline?.mean != null && <ReferenceLine y={baseline.mean} stroke={BRAND} strokeOpacity={0.35} />}
            <XAxis dataKey="date" tickFormatter={fmtDay} tick={{ fill: AXIS_TEXT, fontSize: 11 }} axisLine={{ stroke: GRID }} tickLine={false} minTickGap={28} />
            <YAxis
              width={52}
              tickFormatter={tick}
              tick={{ fill: AXIS_TEXT, fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              domain={zero ? [0, "auto"] : ["auto", "auto"]}
              allowDecimals={decimals || kind === "clock" || kind === "hm"}
            />
            <Tooltip
              cursor={{ stroke: AXIS_TEXT, strokeOpacity: 0.4, fill: "rgba(255,255,255,0.03)" }}
              content={({ active, payload }) => {
                const r = active && payload?.[0] ? (payload[0].payload as Row) : null;
                if (!r) return null;
                return (
                  <TooltipBox
                    title={fmtDayLong(r.date)}
                    rows={[
                      { color: BRAND, label, value: fmt(kind, r.value) },
                      { color: BRAND, label: "Media 7 días", value: fmt(kind, r.avg), dashed: true },
                    ]}
                  />
                );
              }}
            />
            {variant === "bar" ? (
              <Bar dataKey="value" fill={BRAND} fillOpacity={0.45} radius={[4, 4, 0, 0]} maxBarSize={24} isAnimationActive={false} />
            ) : (
              <Line dataKey="value" stroke="none" dot={{ r: 2.5, fill: BRAND, fillOpacity: 0.45, strokeWidth: 0 }} activeDot={{ r: 5, fill: BRAND, stroke: "var(--surface)", strokeWidth: 2 }} isAnimationActive={false} />
            )}
            <Line dataKey="avg" stroke={BRAND} strokeWidth={2} dot={false} activeDot={false} strokeLinecap="round" strokeLinejoin="round" isAnimationActive={false} connectNulls />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
