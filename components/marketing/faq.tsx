import { ChevronDown } from "lucide-react";

/** FAQ con <details> nativo: accesible, sin JS y animado con CSS. */
export function Faq({ items }: { items: { q: string; a: string }[] }) {
  return (
    <div className="w-full">
      {items.map((it, i) => (
        <details key={i} name="faq" className="group border-b [&_summary::-webkit-details-marker]:hidden">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-6 rounded-md py-6 text-left text-lg font-medium">
            {it.q}
            <ChevronDown className="size-5 shrink-0 text-muted-foreground transition-transform duration-300 group-open:rotate-180" aria-hidden />
          </summary>
          <p className="faq-answer pb-6 text-base text-muted-foreground">{it.a}</p>
        </details>
      ))}
    </div>
  );
}
