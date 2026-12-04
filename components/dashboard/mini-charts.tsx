/** Mini gráficos SVG de los widgets del Inicio. Trazos finos; el texto siempre en tinta de texto. */

const TRACK = "var(--surface-2)";

function arc(cx: number, cy: number, r: number, a0: number, a1: number): string {
  // ángulos en vueltas (0 = arriba, sentido horario)
  const p = (a: number) => [cx + r * Math.sin(a * 2 * Math.PI), cy - r * Math.cos(a * 2 * Math.PI)];
  const [x0, y0] = p(a0);
  const [x1, y1] = p(a1);
  return `M${x0.toFixed(2)},${y0.toFixed(2)} A${r},${r} 0 ${a1 - a0 > 0.5 ? 1 : 0} 1 ${x1.toFixed(2)},${y1.toFixed(2)}`;
}

/** Anillo por segmentos (p. ej. fases de sueño sobre un objetivo), con 2 px de separación. */
export function SegmentRing({ segments, total, size = 96, stroke = 8, children }: { segments: Array<{ value: number; color: string }>; total: number; size?: number; stroke?: number; children?: React.ReactNode }) {
  const r = (size - stroke) / 2;
  const c = size / 2;
  const gap = 2 / (2 * Math.PI * r); // 2 px en vueltas
  let a = 0;
  const parts = segments
    .filter((s) => s.value > 0)
    .map((s) => {
      const len = Math.min(s.value / total, 1 - a);
      const out = { a0: a, a1: a + len, color: s.color };
      a += len;
      return out;
    })
    .filter((p) => p.a1 - p.a0 > gap);
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg viewBox={`0 0 ${size} ${size}`} className="size-full" aria-hidden>
        <circle cx={c} cy={c} r={r} fill="none" stroke={TRACK} strokeWidth={stroke} />
        {parts.map((p, i) =>
          p.a1 - p.a0 >= 0.999 ? (
            <circle key={i} cx={c} cy={c} r={r} fill="none" stroke={p.color} strokeWidth={stroke} />
          ) : (
            <path key={i} d={arc(c, c, r, p.a0, p.a1 - (parts.length > 1 ? gap : 0))} fill="none" stroke={p.color} strokeWidth={stroke} strokeLinecap={parts.length > 1 ? "butt" : "round"} />
          ),
        )}
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">{children}</div>
    </div>
  );
}

/** Medidor semicircular 0–100 con zonas y marcador. */
export function Gauge({ value, zones, size = 132 }: { value: number | null; zones: Array<{ to: number; color: string }>; size?: number }) {
  const stroke = 7;
  const r = (size - stroke) / 2 - 2;
  const c = size / 2;
  const toTurn = (v: number) => -0.25 + (Math.max(0, Math.min(100, v)) / 100) * 0.5;
  const gap = 2 / (2 * Math.PI * r);
  let from = 0;
  const marker = value !== null ? [c + r * Math.sin(toTurn(value) * 2 * Math.PI), c - r * Math.cos(toTurn(value) * 2 * Math.PI)] : null;
  return (
    <svg viewBox={`0 0 ${size} ${size / 2 + stroke}`} width={size} height={size / 2 + stroke} aria-hidden className="shrink-0 overflow-visible">
      {zones.map((z, i) => {
        const d = arc(c, c, r, toTurn(from) + (i ? gap : 0), toTurn(z.to));
        from = z.to;
        return <path key={i} d={d} fill="none" stroke={z.color} strokeOpacity={0.85} strokeWidth={stroke} />;
      })}
      {marker && <circle cx={marker[0]} cy={marker[1]} r={6} fill="var(--text)" stroke="var(--surface)" strokeWidth={2.5} />}
    </svg>
  );
}

/** Barra de rango (mín–máx del periodo) con la media marcada. */
export function RangeBar({ min, max, avg, lo, hi, color }: { min: number; max: number; avg: number; lo: number; hi: number; color: string }) {
  const span = hi - lo || 1;
  const x = (v: number) => `${((v - lo) / span) * 100}%`;
  return (
    <div className="relative h-3" aria-hidden>
      <div className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 rounded-full bg-surface-2" />
      <div className="absolute top-1/2 h-1.5 -translate-y-1/2 rounded-full" style={{ left: x(min), width: `calc(${x(max)} - ${x(min)})`, background: color, opacity: 0.55 }} />
      <div className="absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-card" style={{ left: x(avg), background: color }} />
    </div>
  );
}

/** Área con la línea base (tu habitual) discontinua. */
export function AreaTrend({ values, base, color, className }: { values: number[]; base: number | null; color: string; className?: string }) {
  if (values.length < 2) return <div className={className} aria-hidden />;
  const w = 200;
  const h = 56;
  const all = base !== null ? [...values, base] : values;
  const min = Math.min(...all);
  const max = Math.max(...all);
  const span = max - min || 1;
  const y = (v: number) => h - 4 - ((v - min) / span) * (h - 10);
  const pts = values.map((v, i) => [(i / (values.length - 1)) * (w - 6) + 3, y(v)] as const);
  const d = pts.map(([px, py], i) => `${i ? "L" : "M"}${px.toFixed(1)},${py.toFixed(1)}`).join(" ");
  const [lx, ly] = pts[pts.length - 1];
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className={className} preserveAspectRatio="none" aria-hidden>
      <path d={`${d} L${lx},${h} L3,${h} Z`} fill={color} opacity={0.14} />
      {base !== null && <line x1={0} x2={w} y1={y(base)} y2={y(base)} stroke="var(--muted)" strokeDasharray="3 3" strokeWidth={1} vectorEffect="non-scaling-stroke" />}
      <path d={d} fill="none" stroke={color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      <circle cx={lx} cy={ly} r={3} fill={color} stroke="var(--surface)" strokeWidth={1.5} vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

/** Columnas de los últimos días, con la referencia del objetivo. */
export function MiniBars({ bars, goal, color }: { bars: Array<{ label: string; value: number }>; goal: number; color: string }) {
  const max = Math.max(goal, ...bars.map((b) => b.value)) || 1;
  return (
    <div className="flex flex-1 flex-col" aria-hidden>
      <div className="relative flex h-14 items-end gap-1">
        <div className="absolute inset-x-0 border-t border-dashed border-muted-foreground/40" style={{ bottom: `${(goal / max) * 100}%` }} />
        {bars.map((b, i) => (
          <div key={i} className="flex-1 rounded-t-[3px]" style={{ height: `${Math.max(3, (b.value / max) * 100)}%`, background: color, opacity: b.value >= goal ? 1 : 0.55 }} />
        ))}
      </div>
      <div className="mt-1 flex gap-1 text-[10px] text-muted-foreground">
        {bars.map((b, i) => (
          <span key={i} className="flex-1 text-center">
            {b.label}
          </span>
        ))}
      </div>
    </div>
  );
}

/** Escala segmentada con marcador (IMC, estrés…). */
export function SegmentScale({ value, segments, min, max }: { value: number | null; segments: Array<{ to: number; label: string; color: string }>; min: number; max: number }) {
  const pct = (v: number) => ((Math.max(min, Math.min(max, v)) - min) / (max - min)) * 100;
  let from = min;
  return (
    <div aria-hidden>
      <div className="relative flex h-2 gap-0.5">
        {segments.map((s) => {
          const w = pct(s.to) - pct(from);
          from = s.to;
          return <div key={s.label} className="h-full rounded-full" style={{ width: `${w}%`, background: s.color, opacity: 0.75 }} />;
        })}
        {value !== null && <div className="absolute top-1/2 size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-card bg-foreground" style={{ left: `${pct(value)}%` }} />}
      </div>
      <div className="mt-1.5 flex text-[10px] text-muted-foreground">
        {(() => {
          let f = min;
          return segments.map((s) => {
            const w = pct(s.to) - pct(f);
            f = s.to;
            return (
              <span key={s.label} className="truncate" style={{ width: `${w}%` }}>
                {s.label}
              </span>
            );
          });
        })()}
      </div>
    </div>
  );
}
