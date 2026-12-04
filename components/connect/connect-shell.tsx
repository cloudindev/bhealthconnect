import { Logo } from "@/components/brand/logo";

/** Marco mínimo de las páginas públicas de conexión (sin navegación). */
export function ConnectShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="container-site flex h-16 items-center">
        <Logo href={null} />
      </header>
      <main id="main" className="container-site flex max-w-xl flex-1 flex-col justify-center pb-16">
        {children}
      </main>
      <footer className="container-site pb-6 text-xs text-muted-foreground">Información de bienestar, no sustituye consejo médico.</footer>
    </div>
  );
}
