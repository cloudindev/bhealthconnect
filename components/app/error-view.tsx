"use client";

import { RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Pantalla de error amable (en lugar del "Application error" en blanco de Next). */
export function ErrorView({ reset }: { reset?: () => void }) {
  return (
    <div role="alert" className="mx-auto flex min-h-[50vh] max-w-md flex-col items-center justify-center gap-4 text-center">
      <h1 className="text-2xl font-semibold">Algo ha fallado</h1>
      <p className="text-sm text-muted-foreground">Puede que la app se haya actualizado mientras la tenías abierta. Recarga la página y vuelve a intentarlo.</p>
      <div className="flex gap-2">
        <Button className="rounded-full" onClick={() => window.location.reload()}>
          <RotateCcw className="size-4" /> Recargar
        </Button>
        {reset && (
          <Button variant="outline" className="rounded-full" onClick={reset}>
            Reintentar
          </Button>
        )}
      </div>
    </div>
  );
}
