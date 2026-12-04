import type { Metadata } from "next";
import Link from "next/link";
import { MailCheck } from "lucide-react";
import { ResendVerificationForm } from "@/components/auth/simple-forms";

export const metadata: Metadata = { title: "Verifica tu email" };

export default async function VerifyPage({ searchParams }: { searchParams: Promise<{ email?: string }> }) {
  const { email } = await searchParams;
  return (
    <>
      <span className="mb-6 grid size-12 place-items-center rounded-2xl border bg-surface text-brand">
        <MailCheck className="size-6" />
      </span>
      <h1 className="text-3xl font-semibold">Revisa tu email</h1>
      <p className="mb-8 mt-2 text-muted-foreground">
        Te hemos enviado un enlace de verificación{email ? <> a <span className="text-foreground">{email}</span></> : null}. Ábrelo desde este dispositivo para continuar.
      </p>
      {email && <ResendVerificationForm email={email} />}
      <p className="mt-8 text-sm text-muted-foreground">
        ¿Te has equivocado de email?{" "}
        <Link href="/registro" className="text-foreground underline-offset-4 hover:underline">
          Vuelve a registrarte
        </Link>
      </p>
    </>
  );
}
