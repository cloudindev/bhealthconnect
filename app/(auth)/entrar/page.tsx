import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/auth/login-form";
import { getCurrentProfile } from "@/lib/auth/guards";
import { safeNext } from "@/lib/auth/redirect";

export const metadata: Metadata = { title: "Entrar" };

const ERRORS: Record<string, string> = {
  link: "El enlace no es válido o ha caducado. Pide uno nuevo.",
  oauth: "No hemos podido iniciar sesión con Google.",
  disabled: "Esta cuenta está desactivada. Escríbenos a soporte si crees que es un error.",
};

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const sp = await searchParams;
  const next = safeNext(sp.next);
  if (!sp.error && (await getCurrentProfile())) redirect(next);
  return (
    <>
      <h1 className="text-3xl font-semibold">Bienvenido de nuevo</h1>
      <p className="mb-8 mt-2 text-muted-foreground">Entra para ver tu evolución.</p>
      <LoginForm next={next} initialError={sp.error ? ERRORS[sp.error] : undefined} />
      <p className="mt-8 text-sm text-muted-foreground">
        ¿No tienes cuenta?{" "}
        <Link href={`/registro${sp.next ? `?next=${encodeURIComponent(next)}` : ""}`} className="text-foreground underline-offset-4 hover:underline">
          Crear cuenta
        </Link>
      </p>
    </>
  );
}
