"use client";

/** Tooltip común: fecha + filas (muestra de color + etiqueta + valor en tinta de texto). */
export function TooltipBox({ title, rows }: { title: string; rows: Array<{ color?: string; label: string; value: string; dashed?: boolean }> }) {
  return (
    <div className="rounded-xl border bg-popover/95 px-3 py-2 text-xs shadow-lg backdrop-blur">
      <p className="mb-1 font-medium text-foreground">{title}</p>
      {rows.map((r) => (
        <p key={r.label} className="flex items-center gap-2 text-muted-foreground">
          {r.color && <span aria-hidden className="inline-block h-0.5 w-3 rounded" style={{ background: r.color, opacity: r.dashed ? 0.6 : 1 }} />}
          <span>{r.label}</span>
          <span className="ml-auto pl-3 font-mono tabular-nums text-foreground">{r.value}</span>
        </p>
      ))}
    </div>
  );
}

export function Legend({ items }: { items: Array<{ color: string; label: string; style?: "line" | "dot" | "block" }> }) {
  return (
    <ul className="mb-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground" aria-label="Leyenda">
      {items.map((i) => (
        <li key={i.label} className="flex items-center gap-1.5">
          <span
            aria-hidden
            className={i.style === "line" ? "h-0.5 w-4 rounded" : i.style === "dot" ? "size-2 rounded-full" : "size-2.5 rounded-sm"}
            style={{ background: i.color }}
          />
          {i.label}
        </li>
      ))}
    </ul>
  );
}
