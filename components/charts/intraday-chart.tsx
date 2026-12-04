"use client";

import { Brush, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { fmt } from "@/lib/charts/format";
import { AXIS_TEXT, BRAND, GRID, SURFACE } from "@/lib/charts/theme";
import { TooltipBox } from "./chart-tooltip";

/** FC intradía con zoom (arrastra los extremos de la barra inferior). */
export function IntradayChart({ data, height = 260 }: { data: Array<{ t: string; bpm: number }>; height?: number }) {
  return (
    <div style={{ height }} role="img" aria-label={`Frecuencia cardiaca a lo largo del día: ${data.length} mediciones, mínimo ${Math.min(...data.map((d) => d.bpm))} y máximo ${Math.max(...data.map((d) => d.bpm))} lpm`}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
          <CartesianGrid vertical={false} stroke={GRID} />
          <XAxis dataKey="t" tick={{ fill: AXIS_TEXT, fontSize: 11 }} axisLine={{ stroke: GRID }} tickLine={false} minTickGap={36} />
          <YAxis width={44} domain={["dataMin - 5", "dataMax + 5"]} tickFormatter={(v: number) => fmt("int", v)} tick={{ fill: AXIS_TEXT, fontSize: 11 }} axisLine={false} tickLine={false} />
          <Tooltip
            cursor={{ stroke: AXIS_TEXT, strokeOpacity: 0.4 }}
            content={({ active, payload }) => {
              const r = active && payload?.[0] ? (payload[0].payload as { t: string; bpm: number }) : null;
              return r ? <TooltipBox title={r.t} rows={[{ color: BRAND, label: "FC", value: fmt("bpm", r.bpm) }]} /> : null;
            }}
          />
          <Line dataKey="bpm" stroke={BRAND} strokeWidth={2} dot={false} activeDot={{ r: 4, stroke: SURFACE, strokeWidth: 2 }} isAnimationActive={false} />
          <Brush dataKey="t" height={24} stroke={GRID} fill={SURFACE} travellerWidth={8} tickFormatter={() => ""} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
