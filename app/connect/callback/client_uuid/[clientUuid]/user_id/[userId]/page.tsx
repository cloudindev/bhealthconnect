import type { Metadata } from "next";
import { after } from "next/server";
import Link from "next/link";
import { CallbackResult } from "@/components/connect/callback-result";
import { ConnectShell } from "@/components/connect/connect-shell";
import { getCurrentProfile } from "@/lib/auth/guards";
import { readReturnTo } from "@/lib/connect-session";
import { syncConnectionsFromRook } from "@/lib/connections";
import { db } from "@/lib/db";
import { sendEmail } from "@/lib/email/send";
import { appUrl } from "@/lib/env";
import { clientIp, rateLimit } from "@/lib/ratelimit";
import { rookConfig } from "@/lib/rook/config";
import ConnectionSuccessEmail from "@/emails/connection-success";

export const metadata: Metadata = { title: "Conexión", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

/**
 * Destino tras autorizar en el fabricante. ROOK añade /client_uuid/<uuid>/user_id/<id>
 * a nuestra redirect_url. El estado real se consulta a ROOK (no nos fiamos de la URL).
 */
export default async function ConnectCallbackPage({ params }: { params: Promise<{ clientUuid: string; userId: string }> }) {
  const { clientUuid, userId } = await params;
  const rl = await rateLimit("connect-callback", await clientIp(), 30, "10 m");
  const valid = rl.success && clientUuid === rookConfig().clientUuid && /^[A-Za-z0-9-]{1,50}$/.test(userId);
  const profile = valid ? await db.profile.findUnique({ where: { rookUserId: userId } }) : null;

  if (!profile) {
    return (
      <ConnectShell>
        <h1 className="text-3xl font-semibold">No hemos podido completar la conexión</h1>
        <p className="mt-3 text-muted-foreground">El enlace no es válido. Vuelve a intentarlo desde tu panel o desde el email que te enviamos.</p>
        <Link href="/app/dispositivos" className="mt-8 text-brand underline-offset-4 hover:underline">
          Ir a mis dispositivos
        </Link>
      </ConnectShell>
    );
  }

  let newlyConnected: string[] = [];
  let all: string[] = [];
  try {
    const r = await syncConnectionsFromRook(profile);
    newlyConnected = r.newlyConnected;
    all = r.connections.filter((c) => c.status === "CONNECTED").map((c) => c.dataSource);
  } catch {
    // ROOK caído: la notificación `user_connected` corregirá el estado más tarde
  }

  if (newlyConnected.length) {
    after(() =>
      sendEmail({
        to: profile.email,
        subject: `${newlyConnected.join(", ")} conectado con biow`,
        react: ConnectionSuccessEmail({ sources: newlyConnected, url: appUrl("/app") }),
        tags: [{ name: "type", value: "connection_success" }],
      }).then(() => undefined),
    );
  }

  const session = await getCurrentProfile();
  const fallback = session?.id === profile.id ? "/app/dispositivos" : "/";
  const returnTo = (await readReturnTo()) ?? fallback;

  return (
    <ConnectShell>
      <CallbackResult connected={newlyConnected} all={session?.id === profile.id ? all : []} returnTo={returnTo} />
    </ConnectShell>
  );
}
