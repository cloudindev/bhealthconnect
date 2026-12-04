"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";
import { Loader2 } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";

const RANGES = [
  { v: "7", l: "7 d" },
  { v: "30", l: "30 d" },
  { v: "90", l: "90 d" },
  { v: "custom", l: "Personalizado" },
];

/** Barra superior: título + selector de rango y de fuente (en la URL: ?range=&from=&to=&source=). */
export function Topbar({ title, sources, showFilters = true }: { title: string; sources: string[]; showFilters?: boolean }) {
  const router = useRouter();
  const path = usePathname();
  const sp = useSearchParams();
  const [pending, start] = useTransition();
  const range = sp.get("range") ?? "30";
  const source = sp.get("source") ?? "combined";

  const set = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(sp);
    for (const [k, v] of Object.entries(patch)) {
      if (v === null) next.delete(k);
      else next.set(k, v);
    }
    start(() => router.replace(`${path}?${next.toString()}`, { scroll: false }));
  };

  return (
    <div className="flex flex-col gap-4 pb-8 pt-2 md:flex-row md:items-center md:justify-between">
      <h1 className="flex items-center gap-3 text-3xl font-semibold">
        {title}
        {pending && <Loader2 className="size-4 animate-spin text-muted-foreground" aria-label="Cargando" />}
      </h1>
      {showFilters && (
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-full border p-0.5 text-sm" role="group" aria-label="Rango de fechas">
            {RANGES.map((r) => (
              <button
                key={r.v}
                type="button"
                aria-pressed={range === r.v}
                onClick={() => set({ range: r.v, ...(r.v !== "custom" ? { from: null, to: null } : {}) })}
                className={cn("rounded-full px-3 py-1.5 transition-colors", range === r.v ? "bg-surface-2 text-foreground" : "text-muted-foreground hover:text-foreground")}
              >
                {r.l}
              </button>
            ))}
          </div>
          {range === "custom" && (
            <div className="flex items-center gap-1 text-sm">
              <input
                type="date"
                aria-label="Desde"
                defaultValue={sp.get("from") ?? ""}
                onChange={(e) => e.target.value && set({ from: e.target.value })}
                className="h-9 rounded-md border bg-input/30 px-2 [color-scheme:dark]"
              />
              <span className="text-muted-foreground">–</span>
              <input
                type="date"
                aria-label="Hasta"
                defaultValue={sp.get("to") ?? ""}
                onChange={(e) => e.target.value && set({ to: e.target.value })}
                className="h-9 rounded-md border bg-input/30 px-2 [color-scheme:dark]"
              />
            </div>
          )}
          <Select value={source} onValueChange={(v) => set({ source: v === "combined" ? null : v })}>
            <SelectTrigger className="h-9 w-[180px] rounded-full" aria-label="Fuente de datos">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="combined">Vista combinada</SelectItem>
              {sources.map((s) => (
                <SelectItem key={s} value={s}>
                  {s}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}
    </div>
  );
}
