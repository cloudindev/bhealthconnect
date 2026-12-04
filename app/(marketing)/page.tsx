import { Suspense } from "react";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { ArrowRight, Download, Lock, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BiowDevice, DeviceConstellation, Reveal, SignalWaves } from "@/components/visuals";
import { AccountDeletedNotice } from "@/components/marketing/account-deleted-notice";
import { Bento } from "@/components/marketing/bento";
import { Faq } from "@/components/marketing/faq";
import { Hero } from "@/components/marketing/hero";
import { HowItWorksSteps } from "@/components/marketing/how-it-works";
import { CompatMarquee } from "@/components/marketing/marquee";
import { SectionHeading } from "@/components/marketing/section-heading";

export default async function LandingPage() {
  const t = await getTranslations();

  const faq = [1, 2, 3, 4, 5, 6].map((i) => ({ q: t(`faq.q${i}`), a: t(`faq.a${i}`) }));
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };

  return (
    <>
      <Suspense>
        <AccountDeletedNotice />
      </Suspense>
      <Hero
        copy={{
          eyebrow: t("hero.eyebrow"),
          title: t("hero.title"),
          subtitle: t("hero.subtitle"),
          ctaPrimary: t("hero.ctaPrimary"),
          ctaSecondary: t("hero.ctaSecondary"),
          trust: t("hero.trust"),
        }}
      />

      <CompatMarquee title={t("compat.title")} />

      <section id="como-funciona" className="container-site scroll-mt-20 py-28">
        <SectionHeading eyebrow={t("how.eyebrow")} title={t("how.title")} subtitle={t("how.subtitle")} />
        <HowItWorksSteps
          steps={[
            { t: t("how.s1t"), d: t("how.s1d") },
            { t: t("how.s2t"), d: t("how.s2d") },
            { t: t("how.s3t"), d: t("how.s3d") },
          ]}
        />
      </section>

      <section id="producto" className="container-site scroll-mt-20 py-20">
        <SectionHeading eyebrow={t("features.eyebrow")} title={t("features.title")} className="mb-12" />
        <Bento
          items={{
            sleep: { t: t("features.sleepT"), d: t("features.sleepD") },
            hrv: { t: t("features.hrvT"), d: t("features.hrvD") },
            activity: { t: t("features.activityT"), d: t("features.activityD") },
            recovery: { t: t("features.recoveryT"), d: t("features.recoveryD") },
          }}
        />
      </section>

      <section className="container-site py-28">
        <div className="grid items-center gap-12 overflow-hidden rounded-[2rem] border bg-brand-gradient p-8 md:grid-cols-12 md:p-14">
          <div className="md:col-span-5">
            <SectionHeading eyebrow={t("biow.eyebrow")} title={t("biow.title")} subtitle={t("biow.body")} />
            <Reveal delay={0.1} className="mt-8 flex flex-wrap items-center gap-4">
              <Button asChild className="rounded-full">
                <Link href="/registro">
                  {t("biow.cta")} <ArrowRight className="size-4" />
                </Link>
              </Button>
              <span className="rounded-full border px-3 py-1 text-xs text-muted-foreground">{t("biow.soon")}</span>
            </Reveal>
          </div>
          <div className="relative md:col-span-7">
            <DeviceConstellation className="mx-auto max-w-md" />
            <div className="absolute -bottom-4 right-0 w-28 sm:w-36">
              <BiowDevice active />
            </div>
          </div>
        </div>
      </section>

      <section className="container-site py-20">
        <SectionHeading eyebrow={t("privacy.eyebrow")} title={t("privacy.title")} className="mb-12" />
        <div className="grid gap-4 md:grid-cols-3">
          {[
            { Icon: Lock, title: t("privacy.p1t"), body: t("privacy.p1d") },
            { Icon: ShieldCheck, title: t("privacy.p2t"), body: t("privacy.p2d") },
            { Icon: Download, title: t("privacy.p3t"), body: t("privacy.p3d") },
          ].map(({ Icon, title, body }, i) => (
            <Reveal key={title} delay={i * 0.08} className="rounded-3xl border bg-card p-7">
              <Icon className="size-5 text-brand" aria-hidden />
              <h3 className="mt-6 text-lg font-medium">{title}</h3>
              <p className="mt-2 text-muted-foreground">{body}</p>
            </Reveal>
          ))}
        </div>
        <Link href="/privacidad-y-seguridad" className="mt-8 inline-flex items-center gap-2 text-sm text-brand hover:underline">
          {t("privacy.more")} <ArrowRight className="size-4" />
        </Link>
      </section>

      <section className="container-site grid gap-12 py-28 md:grid-cols-12">
        <div className="md:col-span-4">
          <SectionHeading title={t("faq.title")} />
        </div>
        <div className="md:col-span-8">
          <Faq items={faq} />
        </div>
      </section>

      <section className="relative overflow-hidden border-t">
        <SignalWaves className="absolute inset-0 h-full w-full opacity-80" />
        <div className="container-site relative py-32 text-center">
          <Reveal>
            <h2 className="mx-auto max-w-3xl text-4xl font-semibold sm:text-6xl">{t("cta.title")}</h2>
            <Button asChild size="lg" className="mt-10 h-12 rounded-full px-7 text-base">
              <Link href="/registro">
                {t("cta.button")} <ArrowRight className="size-4" />
              </Link>
            </Button>
          </Reveal>
        </div>
      </section>

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
    </>
  );
}
