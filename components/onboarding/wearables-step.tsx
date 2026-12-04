import Link from "next/link";
import { Button } from "@/components/ui/button";

/** Paso 3. La rejilla de conexión se completa en la fase 6. */
export function WearablesStep({ canConnect }: { canConnect: boolean }) {
  return (
    <div className="space-y-6">
      {!canConnect && (
        <p className="rounded-2xl border bg-card p-5 text-sm text-muted-foreground">
          Para conectar wearables necesitamos tu consentimiento de tratamiento de datos.{" "}
          <Link href="/app/onboarding?step=2" className="text-brand underline-offset-4 hover:underline">
            Revisar consentimiento
          </Link>
        </p>
      )}
      <div className="flex justify-end">
        <Button asChild variant="outline" className="rounded-full">
          <Link href="/app/onboarding?step=4">Continuar</Link>
        </Button>
      </div>
    </div>
  );
}
