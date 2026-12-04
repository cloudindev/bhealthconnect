import { cn } from "@/lib/utils";
import { Reveal } from "@/components/visuals";

export function SectionHeading({
  eyebrow,
  title,
  subtitle,
  align = "left",
  className,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  align?: "left" | "center";
  className?: string;
}) {
  return (
    <Reveal className={cn("max-w-2xl", align === "center" && "mx-auto text-center", className)}>
      {eyebrow && <p className="mb-3 font-mono text-xs uppercase tracking-[0.18em] text-brand">{eyebrow}</p>}
      <h2 className="text-4xl font-semibold leading-[1.05] sm:text-5xl">{title}</h2>
      {subtitle && <p className="mt-4 text-lg text-muted-foreground">{subtitle}</p>}
    </Reveal>
  );
}
