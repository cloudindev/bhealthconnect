import { useId } from "react";
import { cn } from "@/lib/utils";

/**
 * Iconos de app de los dispositivos/plataformas compatibles, en SVG inline
 * (48×48, esquina redondeada tipo app icon).
 *
 * Son reproducciones simplificadas para la landing. Antes de producción conviene
 * sustituirlas por los assets oficiales de cada press kit respetando sus
 * guías de marca (basta con cambiar el SVG de cada entrada).
 */

export type BrandId =
  | "fitbit"
  | "garmin"
  | "oura"
  | "polar"
  | "withings"
  | "google-health"
  | "apple-health"
  | "health-connect"
  | "whoop"
  | "dexcom";

export type BrandInfo = { id: BrandId; name: string };

export const BRANDS: BrandInfo[] = [
  { id: "fitbit", name: "Fitbit" },
  { id: "garmin", name: "Garmin" },
  { id: "oura", name: "Oura" },
  { id: "polar", name: "Polar" },
  { id: "withings", name: "Withings" },
  { id: "google-health", name: "Google Health" },
  { id: "apple-health", name: "Apple Health" },
  { id: "health-connect", name: "Health Connect" },
];

const HEART = "M24 39.5C14 32.6 8.5 26.4 8.5 19.6 8.5 14.6 12.3 11 16.9 11c3 0 5.6 1.5 7.1 4 1.5-2.5 4.1-4 7.1-4 4.6 0 8.4 3.6 8.4 8.6 0 6.8-5.5 13-15.5 19.9Z";

function Fitbit() {
  // Rombo de puntos que crecen hacia la derecha
  const cols: { x: number; r: number; n: number }[] = [
    { x: 10.5, r: 1.6, n: 1 },
    { x: 16.5, r: 2, n: 3 },
    { x: 23, r: 2.4, n: 5 },
    { x: 30, r: 2.8, n: 3 },
    { x: 37.5, r: 3.3, n: 1 },
  ];
  return (
    <>
      <rect width="48" height="48" fill="#4cb3bd" />
      {cols.flatMap((c) =>
        Array.from({ length: c.n }, (_, i) => {
          const step = 6.4;
          const y = 24 + (i - (c.n - 1) / 2) * step;
          return <circle key={`${c.x}-${i}`} cx={c.x} cy={y} r={c.r} fill="#fff" />;
        }),
      )}
    </>
  );
}

function Garmin() {
  return (
    <>
      <rect width="48" height="48" fill="#4a4a4a" />
      <path d="M0 0h48v8.5L0 19Z" fill="#4fb0e6" />
      <text x="5" y="13.2" fontSize="6.2" fontWeight="700" fill="#4a4a4a" transform="rotate(-12 5 13)" fontFamily="Arial, Helvetica, sans-serif" letterSpacing="0.3">
        GARMIN
      </text>
      <path d="M33.3 23.5a10 10 0 1 0 0 9" fill="none" stroke="#4fb0e6" strokeWidth="4.2" strokeLinecap="butt" transform="translate(0 4)" />
    </>
  );
}

function Oura() {
  return (
    <>
      <rect width="48" height="48" fill="#344a7a" />
      <rect x="18" y="11" width="12" height="2.2" rx="1.1" fill="#fff" />
      <circle cx="24" cy="27.5" r="9.5" fill="none" stroke="#fff" strokeWidth="2.6" />
    </>
  );
}

function Polar() {
  return (
    <>
      <rect width="48" height="48" fill="#fff" />
      <circle cx="24" cy="24" r="14.5" fill="#d0202f" />
      <path d="M38.5 24a14.5 14.5 0 0 1-29 0Z" fill="#b51c29" opacity="0.55" />
      <rect x="9" y="19.3" width="25" height="5.4" rx="2.7" fill="#fff" />
    </>
  );
}

function Withings({ id }: { id: string }) {
  return (
    <>
      <defs>
        <linearGradient id={`wi-${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#38c6f4" />
          <stop offset="55%" stopColor="#4fd8a6" />
          <stop offset="100%" stopColor="#8ee86a" />
        </linearGradient>
      </defs>
      <rect width="48" height="48" fill="#fff" />
      <path d={HEART} fill={`url(#wi-${id})`} />
    </>
  );
}

function GoogleHealth({ id }: { id: string }) {
  return (
    <>
      <defs>
        <linearGradient id={`gh-a-${id}`} x1="0" y1="0" x2="1" y2="0.6">
          <stop offset="0%" stopColor="#4285f4" />
          <stop offset="55%" stopColor="#7aa7f7" />
          <stop offset="100%" stopColor="#ea4335" />
        </linearGradient>
        <linearGradient id={`gh-b-${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ea4335" />
          <stop offset="45%" stopColor="#fbbc04" />
          <stop offset="100%" stopColor="#34a853" />
        </linearGradient>
        <clipPath id={`gh-c-${id}`}>
          <path d={HEART} />
        </clipPath>
      </defs>
      <rect width="48" height="48" fill="#fff" />
      <g clipPath={`url(#gh-c-${id})`}>
        <rect width="48" height="48" fill={`url(#gh-a-${id})`} />
        <path d="M27 48 41 10h10v38Z" fill={`url(#gh-b-${id})`} />
        <path d="M24.5 44 38 12" stroke="#fff" strokeWidth="2" />
      </g>
    </>
  );
}

function AppleHealth({ id }: { id: string }) {
  return (
    <>
      <defs>
        <linearGradient id={`ah-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ff6b8a" />
          <stop offset="100%" stopColor="#f2393f" />
        </linearGradient>
      </defs>
      <rect width="48" height="48" fill="#fff" />
      <path d={HEART} fill={`url(#ah-${id})`} transform="translate(9.5 1) scale(0.62)" />
    </>
  );
}

function HealthConnect() {
  return (
    <>
      <rect width="48" height="48" fill="#fff" />
      <path d={HEART} fill="none" stroke="#123a3f" strokeWidth="4.5" transform="translate(-2 -1)" />
      <rect x="17" y="22" width="25" height="12" rx="6" fill="#5b8def" transform="rotate(-35 29.5 28)" />
      <circle cx="33.6" cy="25.2" r="3.4" fill="#fff" />
    </>
  );
}

function Whoop() {
  return (
    <>
      <rect width="48" height="48" fill="#0b0b0b" />
      <path d="M9 17.5h4.2l3.4 13 3.6-13h3.6l3.6 13 3.4-13H39l-5.7 18h-4l-3.5-12.2-3.5 12.2h-4Z" fill="#fff" />
    </>
  );
}

function Dexcom() {
  return (
    <>
      <rect width="48" height="48" fill="#58a618" />
      <circle cx="24" cy="24" r="11" fill="none" stroke="#fff" strokeWidth="3.4" />
      <circle cx="24" cy="24" r="3.6" fill="#fff" />
    </>
  );
}

/** Marcas con icono propio; `null` si no hay (se usa el glifo genérico). */
export function brandIdOf(deviceId: string | undefined): BrandId | null {
  const ids: BrandId[] = ["fitbit", "garmin", "oura", "polar", "withings", "google-health", "apple-health", "health-connect", "whoop", "dexcom"];
  return deviceId && (ids as string[]).includes(deviceId) ? (deviceId as BrandId) : null;
}

export function BrandIcon({ id, className, title }: { id: BrandId; className?: string; title?: string }) {
  const uid = useId().replace(/:/g, "");
  const body = {
    fitbit: <Fitbit />,
    garmin: <Garmin />,
    oura: <Oura />,
    polar: <Polar />,
    withings: <Withings id={uid} />,
    "google-health": <GoogleHealth id={uid} />,
    "apple-health": <AppleHealth id={uid} />,
    "health-connect": <HealthConnect />,
    whoop: <Whoop />,
    dexcom: <Dexcom />,
  }[id];
  return (
    <svg
      viewBox="0 0 48 48"
      className={cn("size-10 shrink-0", className)}
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      <defs>
        <clipPath id={`sq-${uid}`}>
          <rect width="48" height="48" rx="11" />
        </clipPath>
      </defs>
      <g clipPath={`url(#sq-${uid})`}>{body}</g>
    </svg>
  );
}
