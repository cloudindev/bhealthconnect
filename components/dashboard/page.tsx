import { Suspense } from "react";
import { Topbar } from "@/components/app/topbar";
import { Disclaimer } from "./blocks";
import { SampleNotice } from "./sample-notice";

/** Cabecera (rango en la URL; el dispositivo se elige en la barra lateral) + aviso de ejemplo + contenido + aviso fijo. */
export function DashboardPage({
  title,
  notice,
  children,
  filters = true,
}: {
  title: string;
  notice?: { text: string; source: string | null } | null;
  children: React.ReactNode;
  filters?: boolean;
}) {
  return (
    <>
      <Suspense fallback={<h1 className="pb-8 pt-2 text-3xl font-semibold">{title}</h1>}>
        <Topbar title={title} showFilters={filters} />
      </Suspense>
      {notice && <SampleNotice text={notice.text} source={notice.source} />}
      {children}
      <Disclaimer />
    </>
  );
}
