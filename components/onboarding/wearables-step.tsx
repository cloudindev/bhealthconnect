import Link from "next/link";
import { Watch } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ConnectGrid } from "@/components/connect/connect-grid";
import { availableDevices } from "@/lib/connections";
import { db } from "@/lib/db";

/** Paso 3 del onboarding: rejilla de wearables (se pueden conectar varios seguidos). */
export async function WearablesStep({ canConnect, profileId }: { canConnect: boolean; profileId: string }) {
  const connections = await db.connection.findMany({ where: { profileId } });
  const statuses = Object.fromEntries(connections.map((c) => [c.dataSource, c.status]));
  const devices = availableDevices().map(({ id, dataSource, name, method, kind }) => ({ id, dataSource, name, method, kind }));
  const any = connections.some((c) => c.status === "CONNECTED");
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
      <ConnectGrid devices={devices} statuses={statuses} returnTo="/app/onboarding?step=3" disabled={!canConnect} columns={1} />
      <p className="flex gap-3 rounded-2xl border bg-card/60 p-4 text-sm text-muted-foreground">
        <Watch className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden />
        <span>
          <span className="font-medium text-foreground">¿Tienes Apple Watch?</span> Conecta Apple Health desde el iPhone con el que está emparejado: los datos del reloj
          llegan a través de él, no hace falta instalar nada en el reloj.
        </span>
      </p>
      <div className="flex justify-end">
        <Button asChild size="lg" variant={any ? "default" : "outline"} className="h-12 rounded-full px-7">
          <Link href="/app/onboarding?step=4">{any ? "Continuar" : "Saltar por ahora"}</Link>
        </Button>
      </div>
    </div>
  );
}
