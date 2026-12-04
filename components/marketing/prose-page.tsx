import { cn } from "@/lib/utils";

/** Contenedor para páginas de texto largo (legal, privacidad). */
export function ProsePage({
  eyebrow,
  title,
  updated,
  children,
  className,
}: {
  eyebrow?: string;
  title: string;
  updated?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <article className={cn("container-site max-w-3xl py-20", className)}>
      {eyebrow && <p className="mb-3 font-mono text-xs uppercase tracking-[0.18em] text-brand">{eyebrow}</p>}
      <h1 className="text-4xl font-semibold sm:text-5xl">{title}</h1>
      {updated && <p className="mt-3 text-sm text-muted-foreground">Última actualización: {updated}</p>}
      <div
        className={cn(
          "mt-12 space-y-5 text-[15px] leading-7 text-muted-foreground",
          "[&_h2]:mt-12 [&_h2]:text-xl [&_h2]:font-medium [&_h2]:text-foreground",
          "[&_h3]:mt-8 [&_h3]:font-medium [&_h3]:text-foreground",
          "[&_strong]:font-medium [&_strong]:text-foreground [&_a]:text-brand [&_a]:underline-offset-4 hover:[&_a]:underline",
          "[&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-5",
          "[&_table]:w-full [&_table]:text-sm [&_td]:border-t [&_td]:py-2 [&_td]:pr-4 [&_th]:py-2 [&_th]:pr-4 [&_th]:text-left [&_th]:font-medium [&_th]:text-foreground",
        )}
      >
        {children}
      </div>
    </article>
  );
}
