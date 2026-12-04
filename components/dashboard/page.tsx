import { Suspense } from "react";
import { Topbar } from "@/components/app/topbar";
import { Disclaimer } from "./blocks";

/** Cabecera (rango + fuente en la URL) + contenido + aviso fijo. */
export function DashboardPage({ title, sources, children, filters = true }: { title: string; sources: string[]; children: React.ReactNode; filters?: boolean }) {
  return (
    <>
      <Suspense fallback={<h1 className="pb-8 pt-2 text-3xl font-semibold">{title}</h1>}>
        <Topbar title={title} sources={sources} showFilters={filters} />
      </Suspense>
      {children}
      <Disclaimer />
    </>
  );
}
