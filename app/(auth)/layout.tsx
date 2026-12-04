import { Logo } from "@/components/brand/logo";
import { SignalWaves } from "@/components/visuals";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <div className="flex flex-col px-6 py-8 sm:px-12">
        <Logo />
        <main id="main" className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-12">
          {children}
        </main>
        <p className="text-xs text-muted-foreground">Información de bienestar, no sustituye consejo médico.</p>
      </div>
      <aside className="relative hidden overflow-hidden border-l bg-surface lg:block" aria-hidden>
        <div className="absolute inset-0 bg-[radial-gradient(70%_60%_at_60%_40%,color-mix(in_oklab,var(--brand)_14%,transparent),transparent)]" />
        <SignalWaves className="absolute inset-x-0 top-1/2 h-72 -translate-y-1/2" />
        <div className="absolute inset-x-12 bottom-14">
          <p className="max-w-md text-3xl font-semibold leading-tight tracking-tight">
            “Conecté mi reloj una vez y desde entonces veo cómo duermo y me recupero, sin hacer nada más.”
          </p>
          <p className="mt-4 text-sm text-muted-foreground">Todos tus wearables y tu biow en un solo lugar.</p>
        </div>
      </aside>
    </div>
  );
}
