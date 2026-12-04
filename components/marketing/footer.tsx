import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { Logo } from "@/components/brand/logo";
import { LanguageSwitcher } from "./language-switcher";

export async function Footer() {
  const t = await getTranslations("footer");
  const nav = await getTranslations("nav");
  const year = new Date().getFullYear();
  const cols = [
    {
      title: nav("product"),
      links: [
        { href: "/#como-funciona", label: nav("how") },
        { href: "/dispositivos", label: nav("devices") },
        { href: "/registro", label: nav("signup") },
        { href: "/entrar", label: nav("login") },
      ],
    },
    {
      title: t("legal"),
      links: [
        { href: "/legal/privacidad", label: t("privacyPolicy") },
        { href: "/legal/terminos", label: t("terms") },
        { href: "/legal/cookies", label: t("cookies") },
        { href: "/privacidad-y-seguridad", label: t("security") },
      ],
    },
    { title: t("support"), links: [{ href: "/soporte", label: t("support") }, { href: "https://biow.es", label: "biow.es" }] },
  ];
  return (
    <footer className="border-t">
      <div className="container-site grid gap-10 py-14 md:grid-cols-12">
        <div className="space-y-4 md:col-span-5">
          <Logo />
          <p className="max-w-xs text-sm text-muted-foreground">{t("tagline")}</p>
          <div className="flex items-center gap-3 text-xs text-muted-foreground">
            <span>{t("language")}</span>
            <LanguageSwitcher />
          </div>
        </div>
        {cols.map((c) => (
          <div key={c.title} className="md:col-span-2">
            <p className="mb-3 text-sm font-medium">{c.title}</p>
            <ul className="space-y-2 text-sm text-muted-foreground">
              {c.links.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="hover:text-foreground">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="container-site flex flex-col gap-2 border-t py-6 text-xs text-muted-foreground sm:flex-row sm:justify-between">
        <p>© {year} biow. {t("rights")}</p>
        <p>{t("disclaimer")}</p>
      </div>
    </footer>
  );
}
