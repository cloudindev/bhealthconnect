"use client";

import { useState } from "react";
import { ChevronRight, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

/** Visor JSON plegable: carga el payload al abrirlo. */
export function RawJson({ id }: { id: string }) {
  const [open, setOpen] = useState(false);
  const [state, setState] = useState<{ loading: boolean; text?: string; error?: string }>({ loading: false });
  const toggle = async () => {
    setOpen((o) => !o);
    if (state.text || state.loading) return;
    setState({ loading: true });
    try {
      const r = await fetch(`/app/datos/raw/${id}`);
      if (!r.ok) throw new Error();
      setState({ loading: false, text: JSON.stringify(await r.json(), null, 2) });
    } catch {
      setState({ loading: false, error: "No se pudo cargar" });
    }
  };
  return (
    <div>
      <button type="button" onClick={toggle} aria-expanded={open} className="inline-flex items-center gap-1 text-xs text-brand hover:underline">
        <ChevronRight className={cn("size-3.5 transition-transform", open && "rotate-90")} aria-hidden />
        JSON
      </button>
      {open && (
        <div className="mt-2">
          {state.loading && <Loader2 className="size-4 animate-spin text-muted-foreground" aria-label="Cargando" />}
          {state.error && <p className="text-xs text-danger">{state.error}</p>}
          {state.text && <pre className="max-h-96 max-w-[80vw] overflow-auto rounded-xl border bg-surface p-3 font-mono text-[11px] leading-relaxed text-muted-foreground">{state.text}</pre>}
        </div>
      )}
    </div>
  );
}
