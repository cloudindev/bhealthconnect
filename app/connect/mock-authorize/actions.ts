"use server";

import { redirect } from "next/navigation";
import { after } from "next/server";
import { appUrl } from "@/lib/env";
import { rookConfig } from "@/lib/rook/config";
import { mockAuthorize } from "@/lib/rook/mock";
import { onMockAuthorized } from "@/lib/ingest/mock-backfill";

/** Simula la pantalla de consentimiento del fabricante (solo ROOK_MOCK=true). */
export async function approveMockAuthorization(form: FormData) {
  const cfg = rookConfig();
  if (!cfg.mock) throw new Error("Solo disponible en modo mock");
  const userId = String(form.get("user_id") ?? "");
  const source = String(form.get("data_source") ?? "");
  const redirectUrl = String(form.get("redirect_url") ?? "");
  if (!redirectUrl.startsWith(appUrl("/connect/callback"))) throw new Error("redirect_url no permitida");
  mockAuthorize(userId, source);
  // Los datos previos llegan en segundo plano, como con ROOK real
  after(() => onMockAuthorized(userId, source));
  redirect(`${redirectUrl}/client_uuid/${cfg.clientUuid}/user_id/${encodeURIComponent(userId)}`);
}
