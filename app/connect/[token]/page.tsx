import type { Metadata } from "next";
import Link from "next/link";
import { ConnectGrid } from "@/components/connect/connect-grid";
import { ConnectShell } from "@/components/connect/connect-shell";
import { InviteAccess } from "@/components/connect/invite-access";
import { InviteConsent } from "@/components/connect/invite-consent";
import { Button } from "@/components/ui/button";
import { SuccessCheck } from "@/components/visuals";
import { getConsents, hasScope } from "@/lib/consent";
import { availableDevices } from "@/lib/connections";
import { db } from "@/lib/db";
import { openInvite, resolveInviteToken } from "@/lib/invites";
import { LEGAL } from "@/lib/legal";
import { clientIp, rateLimit } from "@/lib/ratelimit";

export const metadata: Metadata = { title: "Conecta tu dispositivo", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const REASONS = {
  not_found: ["Enlace no válido", "Este enlace no existe o se ha sustituido por uno más reciente. Revisa el último email que te enviamos."],
  expired: ["Este enlace ha caducado", "Pide al equipo de biow que te reenvíe la invitación o crea tu cuenta directamente."],
  revoked: ["Invitación cancelada", "Esta invitación ya no está activa. Si crees que es un error, escríbenos."],
} as const;

export default async function InvitePage({ params, searchParams }: { params: Promise<{ token: string }>; searchParams: Promise<{ step?: string; method?: string; connected?: string }> }) {
  const { token } = await params;
  const sp = await searchParams;
  const rl = await rateLimit("connect-page", await clientIp(), 60, "10 m");
  const resolved = rl.success ? await resolveInviteToken(token) : ({ ok: false, reason: "not_found" } as const);

  if (!resolved.ok) {
    const [title, body] = REASONS[resolved.reason];
    return (
      <ConnectShell>
        <h1 className="text-3xl font-semibold">{title}</h1>
        <p className="mt-3 text-muted-foreground">{body}</p>
        <div className="mt-8 flex gap-3">
          <Button asChild className="rounded-full">
            <Link href="/registro">Crear cuenta</Link>
          </Button>
          <Button asChild variant="outline" className="rounded-full">
            <Link href="/soporte">Soporte</Link>
          </Button>
        </div>
      </ConnectShell>
    );
  }

  const profile = await openInvite(resolved.invite);
  const consented = hasScope(await getConsents(profile.id), "wearable_data");
  const step = !consented ? "consent" : sp.step === "done" ? "done" : "wearables";
  const name = profile.fullName?.split(" ")[0] ?? resolved.invite.name?.split(" ")[0];

  if (step === "consent") {
    return (
      <ConnectShell>
        <p className="mb-3 font-mono text-xs uppercase tracking-[0.18em] text-brand">Paso 1 de 2</p>
        <h1 className="text-3xl font-semibold">{name ? `Hola ${name}. ` : ""}Antes de conectar</h1>
        <p className="mb-8 mt-3 text-muted-foreground">Tus datos de salud son especialmente sensibles. Elige qué nos permites hacer con ellos.</p>
        <InviteConsent token={token} version={LEGAL.consentVersion} />
      </ConnectShell>
    );
  }

  const connections = await db.connection.findMany({ where: { profileId: profile.id } });
  const statuses = Object.fromEntries(connections.map((c) => [c.dataSource, c.status]));
  const hasConnected = connections.some((c) => c.status === "CONNECTED");
  let devices = availableDevices().map(({ id, dataSource, name, method, kind }) => ({ id, dataSource, name, method, kind }));
  if (sp.method === "app") devices = [...devices.filter((d) => d.method === "app"), ...devices.filter((d) => d.method === "api")];

  if (step === "done") {
    return (
      <ConnectShell>
        <div className="flex flex-col items-center text-center">
          <SuccessCheck size={96} />
          <h1 className="mt-6 text-3xl font-semibold">¡Listo{name ? `, ${name}` : ""}!</h1>
          <p className="mb-8 mt-3 text-muted-foreground">
            {hasConnected ? "Tus datos llegarán solos a partir de ahora. Para verlos, crea una contraseña o entra con un enlace." : "Cuando conectes un dispositivo, tus datos llegarán solos."}
          </p>
        </div>
        <InviteAccess token={token} />
        <Link href={`/connect/${token}?step=wearables`} className="mt-6 block text-center text-sm text-muted-foreground hover:text-foreground">
          Conectar otro dispositivo
        </Link>
      </ConnectShell>
    );
  }

  return (
    <ConnectShell>
      <p className="mb-3 font-mono text-xs uppercase tracking-[0.18em] text-brand">Paso 2 de 2</p>
      <h1 className="text-3xl font-semibold">Elige tus dispositivos</h1>
      <p className="mb-8 mt-3 text-muted-foreground">Puedes conectar varios. Te llevaremos a la web de cada fabricante para autorizarlo y volverás aquí.</p>
      <ConnectGrid devices={devices} statuses={statuses} token={token} returnTo={`/connect/${token}?step=wearables`} />
      <Button asChild className="mt-8 h-11 w-full rounded-full" variant={hasConnected ? "default" : "outline"}>
        <Link href={`/connect/${token}?step=done`}>{hasConnected ? "He terminado" : "Lo haré más tarde"}</Link>
      </Button>
    </ConnectShell>
  );
}
