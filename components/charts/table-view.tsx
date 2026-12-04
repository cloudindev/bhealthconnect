import { fmt, fmtDay, type FormatKind } from "@/lib/charts/format";

/** Vista de tabla accesible de un gráfico (plegada). */
export function TableView({ rows, columns }: { rows: Array<Record<string, string | number | null | undefined>>; columns: Array<{ key: string; label: string; kind?: FormatKind }> }) {
  if (!rows.length) return null;
  return (
    <details className="group mt-3 text-sm">
      <summary className="cursor-pointer select-none text-xs text-muted-foreground hover:text-foreground">Ver tabla de datos</summary>
      <div className="mt-2 max-h-72 overflow-auto rounded-xl border">
        <table className="w-full text-left tabular-nums">
          <thead className="sticky top-0 bg-surface text-xs text-muted-foreground">
            <tr>
              <th className="px-3 py-2 font-medium">Fecha</th>
              {columns.map((c) => (
                <th key={c.key} className="px-3 py-2 font-medium">
                  {c.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {[...rows].reverse().map((r) => (
              <tr key={String(r.date)} className="border-t">
                <td className="px-3 py-1.5 text-muted-foreground">{fmtDay(String(r.date))}</td>
                {columns.map((c) => (
                  <td key={c.key} className="px-3 py-1.5">
                    {typeof r[c.key] === "number" ? fmt(c.kind ?? "dec1", r[c.key] as number) : "—"}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}
