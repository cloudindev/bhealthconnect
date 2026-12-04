import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { SignupForm } from "@/components/auth/signup-form";
import { getCurrentProfile } from "@/lib/auth/guards";
import { safeNext } from "@/lib/auth/redirect";

export const metadata: Metadata = { title: "Crear cuenta" };

export default async function SignupPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const sp = await searchParams;
  if (await getCurrentProfile()) redirect("/app");
  return (
    <>
      <h1 className="text-3xl font-semibold">Crea tu cuenta</h1>
      <p className="mb-8 mt-2 text-muted-foreground">Conecta tus wearables y tu biow en un par de minutos.</p>
      <SignupForm next={safeNext(sp.next, "/app/onboarding")} />
      <p className="mt-8 text-sm text-muted-foreground">
        ¿Ya tienes cuenta?{" "}
        <Link href="/entrar" className="text-foreground underline-offset-4 hover:underline">
          Entrar
        </Link>
      </p>
    </>
  );
}
