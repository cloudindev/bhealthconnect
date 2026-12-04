import type { Metadata } from "next";
import type { BodyFigure } from "@/components/dashboard/body-hologram";
import { BiowStep } from "@/components/onboarding/biow-step";
import { ConsentStep } from "@/components/onboarding/consent-step";
import { DoneStep } from "@/components/onboarding/done-step";
import { OnboardingFrame, StepHeading } from "@/components/onboarding/frame";
import { ProfileStep } from "@/components/onboarding/profile-step";
import { WearablesStep } from "@/components/onboarding/wearables-step";
import { WelcomeStep } from "@/components/onboarding/welcome-step";
import { requireUser } from "@/lib/auth/guards";
import { getConsents, currentConsent } from "@/lib/consent";
import { db } from "@/lib/db";
import { LEGAL } from "@/lib/legal";
import { timeZones } from "@/lib/timezones";

export const metadata: Metadata = { title: "Bienvenida" };

const TITLES: Record<number, [string, string, string]> = {
  1: ["Paso 1 · Perfil", "Cuéntanos sobre ti", "Solo lo básico para personalizar tu panel."],
  2: ["Paso 2 · Consentimiento", "Tú decides qué hacemos con tus datos", "Tus datos de salud son especialmente sensibles. Cada permiso es independiente y puedes cambiarlo cuando quieras."],
  3: ["Paso 3 · Wearables", "Conecta tus wearables", "Puedes conectar varios seguidos. A partir de ahora, los datos llegarán solos."],
  4: ["Paso 4 · Tu biow", "Vincula tu biow", "Registra tu regenerador con su número de serie. Puedes hacerlo más tarde."],
};

export default async function OnboardingPage({ searchParams }: { searchParams: Promise<{ step?: string }> }) {
  const profile = await requireUser({ next: "/app/onboarding" });
  const consent = currentConsent(await getConsents(profile.id));
  const raw = (await searchParams).step;
  const requested = raw === undefined ? -1 : Number(raw);

  // Paso por defecto: bienvenida si no ha empezado; si no, el primero pendiente. No se puede saltar el consentimiento.
  let step = requested >= 0 && requested <= 5 ? requested : !profile.fullName && !consent ? 0 : !profile.fullName ? 1 : !consent ? 2 : 3;
  if (step >= 3 && step <= 4 && !consent) step = 2;
  if (step === 5 && !profile.onboardedAt) step = 4;
  const canConnect = consent?.scopes.includes("wearable_data") ?? false;
  const first = profile.fullName?.split(" ")[0] ?? "";

  let doneItems: Array<{ label: string; done: boolean; hint?: string }> = [];
  if (step === 5) {
    const [connected, biows] = await Promise.all([
      db.connection.count({ where: { profileId: profile.id, status: { in: ["CONNECTED", "PENDING"] } } }),
      db.biowDevice.count({ where: { profileId: profile.id } }),
    ]);
    doneItems = [
      { label: "Perfil completado", done: true },
      { label: "Consentimiento registrado", done: Boolean(consent) },
      { label: connected ? `${connected} ${connected === 1 ? "wearable conectado" : "wearables conectados"}` : "Ningún wearable todavía", done: connected > 0, hint: connected ? undefined : "Conectar" },
      { label: biows ? "biow vinculado" : "biow sin vincular", done: biows > 0, hint: biows ? undefined : "Vincular" },
    ];
  }

  return (
    <OnboardingFrame step={step} initialFigure={(profile.bodyFigure as BodyFigure) ?? null} onboarded={Boolean(profile.onboardedAt)}>
      {step === 0 && <WelcomeStep name={first} />}
      {step >= 1 && step <= 4 && (
        <div>
          <StepHeading eyebrow={TITLES[step][0]} title={TITLES[step][1]} subtitle={TITLES[step][2]} />
          {step === 1 && (
            <ProfileStep zones={timeZones()} fresh={!profile.fullName} defaults={{ fullName: profile.fullName ?? "", timeZone: profile.timeZone, locale: profile.locale }} />
          )}
          {step === 2 && <ConsentStep version={LEGAL.consentVersion} initial={consent?.scopes} />}
          {step === 3 && <WearablesStep canConnect={canConnect} profileId={profile.id} />}
          {step === 4 && <BiowStep />}
        </div>
      )}
      {step === 5 && <DoneStep name={first} items={doneItems} />}
    </OnboardingFrame>
  );
}
