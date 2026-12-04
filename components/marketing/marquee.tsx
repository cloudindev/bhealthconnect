import { DEVICES } from "@/lib/devices";

/** Marquee infinito y lento con los wearables compatibles (wordmarks monocromo). */
export function CompatMarquee({ title }: { title: string }) {
  const names = [...DEVICES.map((d) => d.name), "Samsung Health", "Google Fit"];
  const row = [...names, ...names];
  return (
    <section aria-label={title} className="border-y bg-surface/40 py-10">
      <p className="container-site mb-6 text-center text-sm text-muted-foreground">{title}</p>
      <div className="mask-fade-x overflow-hidden">
        <ul className="flex w-max animate-marquee gap-14 pr-14 motion-reduce:animate-none">
          {row.map((n, i) => (
            <li
              key={`${n}-${i}`}
              aria-hidden={i >= names.length}
              className="whitespace-nowrap text-xl font-semibold tracking-tight text-foreground/60 transition-colors hover:text-foreground"
            >
              {n}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
