import { BiowIcon } from "@/components/visuals/biow-icon";
import { listBiow } from "@/lib/biow/devices";
import { AddBiowButton, BiowCard } from "./biow-card";

/** Sección "Mi biow" de Dispositivos. Solo vinculación: aún no hay datos del biow. */
export async function BiowSection({ profileId, openNew }: { profileId: string; openNew?: boolean }) {
  const devices = await listBiow(profileId);
  return (
    <section aria-labelledby="biow" className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 id="biow" className="text-xl font-medium">
            Mi biow
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">Pronto podrás ver cómo tu biow influye en tu descanso y recuperación.</p>
        </div>
        {/* Un único botón en posición fija: no se remonta al pasar de 0 a 1 biow */}
        <AddBiowButton defaultOpen={openNew} first={devices.length === 0} />
      </div>
      {devices.length ? (
        <div className="grid gap-4 md:grid-cols-2">
          {devices.map((d) => (
            <BiowCard
              key={d.id}
              d={{
                id: d.id,
                serialNumber: d.serialNumber,
                model: d.model,
                nickname: d.nickname,
                purchasedAt: d.purchasedAt?.toISOString() ?? null,
                status: d.status,
                rejectReason: d.rejectReason,
                hasProof: Boolean(d.proofUrl),
                linkedAt: d.linkedAt.toISOString(),
              }}
            />
          ))}
        </div>
      ) : (
        <div className="glass flex flex-col items-center gap-6 rounded-3xl p-8 text-center sm:flex-row sm:text-left">
          <BiowIcon className="size-24" stroke={4.5} />
          <div className="flex-1 space-y-2">
            <p className="font-medium">¿Tienes un biow?</p>
            <p className="text-sm text-muted-foreground">Vincúlalo con su número de serie para tenerlo todo en un sitio.</p>
          </div>
        </div>
      )}
    </section>
  );
}
