import Link from "next/link";

export function Stat({ label, value, hint, href }: { label: string; value: string | number; hint?: string; href?: string }) {
  const body = (
    <>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-1 font-mono text-2xl font-semibold tabular-nums">{value}</p>
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </>
  );
  return href ? (
    <Link href={href} className="rounded-2xl border bg-card p-4 transition-colors hover:border-brand/40">
      {body}
    </Link>
  ) : (
    <div className="rounded-2xl border bg-card p-4">{body}</div>
  );
}

/** Barras horizontales simples (HTML) con el valor al final. Una sola serie → sin leyenda. */
export function BarList({ items, total, unit = "" }: { items: Array<{ label: string; value: number }>; total?: number; unit?: string }) {
  const max = Math.max(1, ...items.map((i) => i.value));
  if (!items.length) return <p className="py-6 text-center text-sm text-muted-foreground">Sin datos.</p>;
  return (
    <ul className="space-y-2.5">
      {items.map((i) => (
        <li key={i.label} className="grid grid-cols-[8rem_1fr_auto] items-center gap-3 text-sm">
          <span className="truncate text-muted-foreground">{i.label}</span>
          <span className="h-3 rounded-r-[4px] bg-brand/70" style={{ width: `${Math.max(2, (i.value / max) * 100)}%` }} aria-hidden />
          <span className="font-mono tabular-nums">
            {i.value}
            {unit}
            {total ? <span className="ml-1 text-xs text-muted-foreground">({Math.round((i.value / total) * 100)} %)</span> : null}
          </span>
        </li>
      ))}
    </ul>
  );
}
