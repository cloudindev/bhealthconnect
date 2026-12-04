import { BandIcon, PhoneIcon, RingIcon, WatchIcon } from "@/components/visuals/device-icons";
import { BrandIcon, brandIdOf } from "@/components/marketing/brand-logos";
import { deviceBySource, type DeviceInfo } from "@/lib/devices";
import { cn } from "@/lib/utils";

/** Icono de la app de la marca si la conocemos; si no, glifo lineal genérico por tipo de dispositivo. */
export function DeviceGlyph({ kind, source, className }: { kind: DeviceInfo["kind"]; source?: string; className?: string }) {
  const brand = brandIdOf(source ? deviceBySource(source)?.id : undefined);
  if (brand) return <BrandIcon id={brand} className={cn("shadow-[0_0_0_1px_rgba(255,255,255,0.08)]", className)} />;
  return (
    <span className={cn("inline-grid place-items-center rounded-xl border bg-surface-2 text-foreground", className)} aria-hidden>
      <svg viewBox="0 0 48 48" className="size-[60%]">
        {kind === "watch" && <WatchIcon />}
        {kind === "ring" && <RingIcon />}
        {(kind === "band" || kind === "sensor") && <BandIcon />}
        {kind === "phone" && <PhoneIcon />}
        {kind === "scale" && (
          <g fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
            <rect x="7" y="9" width="34" height="30" rx="6" />
            <path d="M17 18a9 9 0 0 1 14 0" />
            <path d="M24 18l2.5-3" />
          </g>
        )}
      </svg>
    </span>
  );
}
