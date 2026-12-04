/** Iconos lineales de dispositivos (SVG puros, sin dependencias). Dibujados en una caja de 48×48. */

type IconProps = { x?: number; y?: number; size?: number; stroke?: string };

function wrap(children: React.ReactNode, { x = 0, y = 0, size = 48, stroke = "currentColor" }: IconProps) {
  const s = size / 48;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} fill="none" stroke={stroke} strokeWidth={1.5 / s} strokeLinecap="round" strokeLinejoin="round">
      {children}
    </g>
  );
}

export const WatchIcon = (p: IconProps) =>
  wrap(
    <>
      <path d="M17 10 l2-7h10l2 7M17 38l2 7h10l2-7" />
      <rect x="12" y="10" width="24" height="28" rx="8" />
      <path d="M24 18v6l4 3" />
      <path d="M36 21h2v6h-2" />
    </>,
    p,
  );

export const RingIcon = (p: IconProps) =>
  wrap(
    <>
      <ellipse cx="24" cy="28" rx="15" ry="11" />
      <ellipse cx="24" cy="26" rx="15" ry="11" />
      <path d="M19 15.5l5-3 5 3" />
    </>,
    p,
  );

export const BandIcon = (p: IconProps) =>
  wrap(
    <>
      <rect x="6" y="17" width="36" height="14" rx="7" />
      <rect x="17" y="19.5" width="14" height="9" rx="3" />
      <path d="M20.5 24h2l1-2 1.5 4 1-2h1.5" />
    </>,
    p,
  );

export const PhoneIcon = (p: IconProps) =>
  wrap(
    <>
      <rect x="14" y="5" width="20" height="38" rx="5" />
      <path d="M21 9h6" />
      <path d="M19 26l3-3 3 4 4-6" />
    </>,
    p,
  );

export const DashboardIcon = (p: IconProps) =>
  wrap(
    <>
      <rect x="5" y="8" width="38" height="28" rx="4" />
      <path d="M17 42h14M24 36v6" />
      <path d="M11 28v-4M17 28v-8M23 28v-6M29 28v-11M35 28v-5" />
    </>,
    p,
  );
