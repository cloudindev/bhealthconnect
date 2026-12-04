import { BRANDS, BrandIcon } from "./brand-logos";

/** Marquee infinito y lento con los dispositivos compatibles (icono + nombre). */
export function CompatMarquee({ title }: { title: string }) {
  const row = [...BRANDS, ...BRANDS];
  return (
    <section aria-label={title} className="border-y bg-surface/40 py-12">
      <p className="container-site mb-8 text-center text-sm text-muted-foreground">{title}</p>
      <div className="mask-fade-x overflow-hidden">
        <ul className="flex w-max animate-marquee gap-3 pr-3 hover:[animation-play-state:paused] motion-reduce:animate-none">
          {row.map((b, i) => (
            <li
              key={`${b.id}-${i}`}
              aria-hidden={i >= BRANDS.length}
              className="group flex h-[72px] shrink-0 items-center gap-3.5 rounded-2xl border bg-card/80 pl-3.5 pr-6 transition-colors duration-300 hover:border-foreground/15 hover:bg-card"
            >
              <BrandIcon
                id={b.id}
                className="size-11 rounded-[11px] shadow-[0_0_0_1px_rgba(255,255,255,0.08),0_8px_20px_-10px_rgba(0,0,0,0.9)] transition-transform duration-300 group-hover:scale-105"
              />
              <span className="whitespace-nowrap text-[15px] font-medium text-foreground/85 transition-colors group-hover:text-foreground">
                {b.name}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
