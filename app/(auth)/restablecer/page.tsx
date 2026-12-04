import type { Metadata } from "next";
import { ResetPasswordForm } from "@/components/auth/simple-forms";
import { requireUser } from "@/lib/auth/guards";

export const metadata: Metadata = { title: "Nueva contraseña", robots: { index: false } };

export default async function ResetPage() {
  await requireUser({ next: "/restablecer" });
  return (
    <>
      <h1 className="text-3xl font-semibold">Crea una contraseña</h1>
      <p className="mb-8 mt-2 text-muted-foreground">La usarás para entrar a partir de ahora.</p>
      <ResetPasswordForm />
    </>
  );
}
