"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useMotionValueEvent, useScroll } from "motion/react";
import { Menu, X } from "lucide-react";
import { useState } from "react";
import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function Navbar() {
  const t = useTranslations("nav");
  const { scrollY } = useScroll();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  useMotionValueEvent(scrollY, "change", (y) => setScrolled(y > 12));

  const links = [
    { href: "/#producto", label: t("product") },
    { href: "/#como-funciona", label: t("how") },
    { href: "/dispositivos", label: t("devices") },
    { href: "/privacidad-y-seguridad", label: t("privacy") },
  ];

  return (
    <header className="fixed inset-x-0 top-0 z-50">
      <div
        className={cn(
          "border-b transition-colors duration-300",
          scrolled || open ? "glass border-border" : "border-transparent",
        )}
      >
        <nav className="container-site flex h-16 items-center justify-between gap-6" aria-label="Principal">
          <Logo />
          <ul className="hidden items-center gap-7 text-sm text-muted-foreground md:flex">
            {links.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="transition-colors hover:text-foreground">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
          <div className="hidden items-center gap-2 md:flex">
            <Button asChild variant="ghost" size="sm">
              <Link href="/entrar">{t("login")}</Link>
            </Button>
            <Button asChild size="sm" className="rounded-full px-4">
              <Link href="/registro">{t("signup")}</Link>
            </Button>
          </div>
          <button
            type="button"
            className="-mr-2 rounded-lg p-2 md:hidden"
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={t("menu")}
            onClick={() => setOpen((o) => !o)}
          >
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </nav>
        {open && (
          <div id="mobile-menu" className="container-site pb-6 md:hidden">
            <ul className="space-y-1 py-2">
              {links.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} onClick={() => setOpen(false)} className="block rounded-lg px-2 py-3 text-lg">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
            <div className="grid grid-cols-2 gap-2">
              <Button asChild variant="outline">
                <Link href="/entrar">{t("login")}</Link>
              </Button>
              <Button asChild>
                <Link href="/registro">{t("signup")}</Link>
              </Button>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
