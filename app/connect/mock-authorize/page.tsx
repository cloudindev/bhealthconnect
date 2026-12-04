import { notFound } from "next/navigation";
import { ConnectShell } from "@/components/connect/connect-shell";
import { Button } from "@/components/ui/button";
import { rookConfig } from "@/lib/rook/config";
import { approveMockAuthorization } from "./actions";

export const metadata = { title: "Autorización simulada", robots: { index: false } };

export default async function MockAuthorizePage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  if (!rookConfig().mock) notFound();
  const sp = await searchParams;
  return (
    <ConnectShell>
      <p className="mb-3 font-mono text-xs uppercase tracking-[0.18em] text-warn">Modo mock · desarrollo</p>
      <h1 className="text-3xl font-semibold">{sp.data_source} quiere compartir tus datos con biow</h1>
      <p className="mt-3 text-muted-foreground">Esta pantalla sustituye al consentimiento del fabricante cuando ROOK_MOCK=true. No se contacta con ningún servicio real.</p>
      <form action={approveMockAuthorization} className="mt-8 flex gap-3">
        <input type="hidden" name="user_id" value={sp.user_id ?? ""} />
        <input type="hidden" name="data_source" value={sp.data_source ?? ""} />
        <input type="hidden" name="redirect_url" value={sp.redirect_url ?? ""} />
        <Button type="submit" className="rounded-full">Autorizar</Button>
      </form>
    </ConnectShell>
  );
}
