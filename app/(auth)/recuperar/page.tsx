import type { Metadata } from "next";
import Link from "next/link";
import { RecoverForm } from "@/components/auth/simple-forms";

export const metadata: Metadata = { title: "Recuperar contraseña" };

export default function RecoverPage() {
  return (
    <>
      <h1 className="text-3xl font-semibold">Recupera tu acceso</h1>
      <p className="mb-8 mt-2 text-muted-foreground">Te enviaremos un enlace para crear una contraseña nueva.</p>
      <RecoverForm />
      <p className="mt-8 text-sm text-muted-foreground">
        <Link href="/entrar" className="text-foreground underline-offset-4 hover:underline">
          Volver a entrar
        </Link>
      </p>
    </>
  );
}
