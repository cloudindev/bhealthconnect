/**
 * Regenera las tablas normalizadas desde RawPayload.
 *   pnpm reprocess --user <id|email> [--from YYYY-MM-DD]
 */
import { parseArgs } from "node:util";
import { db } from "@/lib/db";
import { reprocessUser } from "@/lib/ingest/bulk";

async function main() {
  const { values } = parseArgs({ options: { user: { type: "string" }, from: { type: "string" } } });
  if (!values.user) throw new Error("Uso: pnpm reprocess --user <id|email> [--from YYYY-MM-DD]");
  if (values.from && !/^\d{4}-\d{2}-\d{2}$/.test(values.from)) throw new Error("--from debe ser YYYY-MM-DD");
  const u = values.user.toLowerCase();
  const profile = await db.profile.findFirst({ where: u.includes("@") ? { email: u } : { id: u }, select: { id: true, email: true } });
  if (!profile) throw new Error("Usuario no encontrado");
  const t = Date.now();
  const r = await reprocessUser(profile.id, values.from);
  console.log(`${profile.email}: ${r.raws} raws → ${r.created} filas nuevas, ${r.updated} actualizadas, ${r.skipped} descartadas (versión menor o repetidas), ${r.errors} errores · ${Math.round((Date.now() - t) / 1000)} s`);
  await db.auditLog.create({ data: { actorId: null, action: "ingest.reprocessed", target: profile.id, meta: { from: values.from ?? null, ...r } } });
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exit(1);
  });
