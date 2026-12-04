import type { Prisma } from "@prisma/client";

export type RawFilters = { kind?: string; type?: string; source?: string; from?: string; to?: string; page?: string };
const ISO = /^\d{4}-\d{2}-\d{2}$/;
export const RAW_KINDS = ["data", "notification", "pull", "mock"] as const;

/** Filtros de la tabla de datos en bruto → where de Prisma (siempre acotado al usuario). Puro. */
export function rawWhere(profileId: string, f: RawFilters): Prisma.RawPayloadWhereInput {
  const range: Prisma.DateTimeFilter = {};
  if (f.from && ISO.test(f.from)) range.gte = new Date(`${f.from}T00:00:00Z`);
  if (f.to && ISO.test(f.to)) range.lte = new Date(`${f.to}T23:59:59Z`);
  return {
    profileId,
    ...(f.kind && (RAW_KINDS as readonly string[]).includes(f.kind) ? { kind: f.kind } : {}),
    ...(f.type ? { dataStructure: f.type.slice(0, 60) } : {}),
    ...(f.source ? { source: f.source.slice(0, 60) } : {}),
    ...(range.gte || range.lte ? { receivedAt: range } : {}),
  };
}
