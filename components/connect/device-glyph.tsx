import { BandIcon, PhoneIcon, RingIcon, WatchIcon } from "@/components/visuals/device-icons";
import type { DeviceInfo } from "@/lib/devices";
import { cn } from "@/lib/utils";

/** Glifo lineal genérico por tipo de dispositivo (sin logos de marca). */
export function DeviceGlyph({ kind, className }: { kind: DeviceInfo["kind"]; className?: string }) {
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
