"use client";

import { useSearchParams } from "next/navigation";
import { CheckCircle2 } from "lucide-react";

/** Aviso tras eliminar la cuenta (?cuenta=eliminada). Cliente para no volver dinámica la landing. */
export function AccountDeletedNotice() {
  const sp = useSearchParams();
  if (sp.get("cuenta") !== "eliminada") return null;
  return (
    <div role="status" className="fixed inset-x-4 top-20 z-50 mx-auto flex max-w-xl items-center gap-3 rounded-2xl border border-brand/30 bg-background/90 px-5 py-3 text-sm shadow-lg backdrop-blur">
      <CheckCircle2 className="size-5 shrink-0 text-brand" aria-hidden />
      Tu cuenta se ha eliminado. Hemos revocado el acceso a tus wearables y borrado tus datos.
    </div>
  );
}
