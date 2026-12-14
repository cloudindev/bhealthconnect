import type { Metadata } from "next";
import Link from "next/link";
import { ConnectionCard } from "@/components/app/connection-card";
import { ReconnectButton } from "@/components/app/reconnect-button";
import { ConnectGrid } from "@/components/connect/connect-grid";
import { BiowSection } from "@/components/biow/biow-section";
import { requireUser } from "@/lib/auth/guards";
import { profileHasScope } from "@/lib/consent";
import { availableDevices, listConnections } from "@/lib/connections";
import { APP_SOURCES, deviceBySource, hardwareOf } from "@/lib/devices";

export const metadata: Metadata = { title: "Dispositivos" };

export default async function DevicesPage({ searchParams }: { searchParams: Promise<{ connected?: string; biow?: string }> }) {
  const profile = await requireUser();
  const sp = await searchParams;
  const [connections, canConnect] = await Promise.all([listConnections(profile.id), profileHasScope(profile.id, "wearable_data")]);
  const statuses = Object.fromEntries(connections.map((c) => [c.dataSource, c.status]));
  const devices = availableDevices().map(({ id, dataSource, name, method, kind }) => ({ id, dataSource, name, method, kind }));
  const visible = connections.filter((c) => c.status !== "DISCONNECTED" || c.lastDataAt);

  return (
    <div className="space-y-14">
      <div>
        <h1 className="text-3xl font-semibold">Dispositivos</h1>
        <p className="mt-2 text-muted-foreground">Tus wearables y tu biow, en un solo sitio.</p>
        {sp.connected && <p className="mt-4 rounded-xl border border-brand/30 bg-brand/10 px-4 py-3 text-sm text-brand">{sp.connected} ya estaba conectado.</p>}
      </div>

      <section aria-labelledby="wearables">
        <h2 id="wearables" className="mb-4 text-xl font-medium">
          Mis wearables
        </h2>
        {visible.length ? (
          <div className="grid gap-4 md:grid-cols-2">
            {visible.map((c) => (
              <ConnectionCard
                key={c.id}
                c={{
                  id: c.id,
                  dataSource: c.dataSource,
                  nickname: c.nickname,
                  status: c.status,
                  isPrimary: c.isPrimary,
                  lastDataAt: c.lastDataAt?.toISOString() ?? null,
                  connectedAt: c.connectedAt?.toISOString() ?? null,
                  lastError: c.lastError,
                  kind: deviceBySource(c.dataSource)?.kind ?? "watch",
                  deviceNames: c.deviceNames,
                  hardware: hardwareOf(c.dataSource, c.deviceNames),
                }}
                reconnect={APP_SOURCES.includes(c.dataSource) ? null : <ReconnectButton source={c.dataSource} />}
              />
            ))}
          </div>
        ) : (
          <p className="rounded-2xl border border-dashed p-8 text-center text-muted-foreground">Aún no has conectado ningún wearable.</p>
        )}
      </section>

      <section aria-labelledby="add">
        <h2 id="add" className="mb-1 text-xl font-medium">
          Añadir un dispositivo
        </h2>
        <p className="mb-5 text-sm text-muted-foreground">Puedes conectar varios a la misma cuenta. El panel muestra los datos de uno cada vez: elígelo en «Ver datos de», en el menú lateral.</p>
        {!canConnect && (
          <p className="mb-4 rounded-2xl border bg-card p-4 text-sm text-muted-foreground">
            Necesitamos tu consentimiento para conectar wearables.{" "}
            <Link href="/app/privacidad" className="text-brand hover:underline">
              Gestionar consentimiento
            </Link>
          </p>
        )}
        <ConnectGrid devices={devices} statuses={statuses} returnTo="/app/dispositivos" disabled={!canConnect} />
      </section>

      <BiowSection profileId={profile.id} openNew={sp.biow === "new"} />
    </div>
  );
}
