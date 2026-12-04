import "server-only";
import { cookies } from "next/headers";
import { signValue, verifySignedValue } from "@/lib/crypto";

export const RETURN_COOKIE = "bhc_return";

/** Solo destinos internos de la app o del flujo de invitación. */
export function safeReturnTo(v: unknown, fallback = "/app/dispositivos"): string {
  if (typeof v !== "string") return fallback;
  if (!/^\/(app|connect)(\/|\?|$)/.test(v) || v.startsWith("//")) return fallback;
  return v;
}

export async function setReturnTo(path: string) {
  (await cookies()).set(RETURN_COOKIE, signValue(path, 30 * 60), { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 30 * 60 });
}

export async function readReturnTo(): Promise<string | null> {
  return verifySignedValue((await cookies()).get(RETURN_COOKIE)?.value);
}
