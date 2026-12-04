import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { ConsentStep } from "@/components/onboarding/consent-step";
import { OnboardingProgress } from "@/components/onboarding/progress";
import { ProfileStep } from "@/components/onboarding/profile-step";
import { StepTransition } from "@/components/onboarding/step-transition";
import { DoneStep } from "@/components/onboarding/done-step";
import { WearablesStep } from "@/components/onboarding/wearables-step";
import { BiowStep } from "@/components/onboarding/biow-step";
import { requireUser } from "@/lib/auth/guards";
import { getConsents, currentConsent } from "@/lib/consent";
import { LEGAL } from "@/lib/legal";
import { timeZones } from "@/lib/timezones";

export const metadata: Metadata = { title: "Bienvenida" };

const TITLES: Record<number, [string, string]> = {
  1: ["Cuéntanos sobre ti", "Solo lo básico para personalizar tu panel."],
  2: ["Tu consentimiento", "Tus datos de salud son especialmente sensibles. Tú decides qué hacemos con ellos."],
  3: ["Conecta tus wearables", "Puedes conectar varios seguidos. Los datos llegarán solos a partir de ahora."],
  4: ["Vincula tu biow", "Registra tu regenerador biow con su número de serie. Puedes hacerlo más tarde."],
};

export default async function OnboardingPage({ searchParams }: { searchParams: Promise<{ step?: string }> }) {
  const profile = await requireUser({ next: "/app/onboarding" });
  const consent = currentConsent(await getConsents(profile.id));
  const requested = Number((await searchParams).step ?? 0);

  // Paso por defecto: el primero pendiente. No se puede saltar el consentimiento.
  let step = requested >= 1 && requested <= 5 ? requested : !profile.fullName ? 1 : !consent ? 2 : 3;
  if (step >= 3 && step <= 4 && !consent) step = 2;
  if (step === 5 && !profile.onboardedAt) step = 4;
  const canConnect = consent?.scopes.includes("wearable_data") ?? false;

  return (
    <div className="min-h-dvh">
      <header className="container-site flex h-16 items-center justify-between">
        <Logo href={null} />
        {profile.onboardedAt && step < 5 && (
          <Button asChild variant="ghost" size="sm">
            <Link href="/app">Ir a mi panel</Link>
          </Button>
        )}
      </header>
      <main id="main" className="container-site max-w-2xl pb-20 pt-8">
        {step < 5 && <OnboardingProgress step={step} />}
        <StepTransition step={step}>
          {step < 5 ? (
            <div className="mt-12">
              <h1 className="text-4xl font-semibold">{TITLES[step][0]}</h1>
              <p className="mb-10 mt-3 text-lg text-muted-foreground">{TITLES[step][1]}</p>
              {step === 1 && (
                <ProfileStep zones={timeZones()} defaults={{ fullName: profile.fullName ?? "", timeZone: profile.timeZone, locale: profile.locale }} />
              )}
              {step === 2 && <ConsentStep version={LEGAL.consentVersion} initial={consent?.scopes} />}
              {step === 3 && <WearablesStep canConnect={canConnect} profileId={profile.id} />}
              {step === 4 && <BiowStep />}
            </div>
          ) : (
            <DoneStep name={profile.fullName?.split(" ")[0] ?? ""} />
          )}
        </StepTransition>
      </main>
    </div>
  );
}
