import Link from "next/link";
import { cn } from "@/lib/utils";

/** Logotipo textual de biow + marca de pulso. Sustituible por el SVG oficial de la marca. */
export function Logo({ className, href = "/", suffix = true }: { className?: string; href?: string | null; suffix?: boolean }) {
  const content = (
    <span className={cn("inline-flex items-center gap-2 font-semibold tracking-tight", className)}>
      <svg viewBox="0 0 24 24" className="size-6" aria-hidden>
        <circle cx="12" cy="12" r="11" fill="none" stroke="var(--brand)" strokeOpacity="0.35" />
        <path d="M3 12h4l2-4 3 9 2.5-6 1.5 1h5" fill="none" stroke="var(--brand)" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span className="text-[1.15rem] leading-none">biow</span>
      {suffix && <span className="text-xs font-normal text-muted-foreground">Health Connect</span>}
    </span>
  );
  if (href === null) return content;
  return (
    <Link href={href} aria-label="biow Health Connect — inicio" className="rounded-md">
      {content}
    </Link>
  );
}
