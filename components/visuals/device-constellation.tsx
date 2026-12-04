"use client";

import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { useRef } from "react";
import { BandIcon, PhoneIcon, RingIcon, WatchIcon } from "./device-icons";

const C = 240;
const SATELLITES = [
  { angle: -140, Icon: WatchIcon, label: "Reloj" },
  { angle: -40, Icon: RingIcon, label: "Anillo" },
  { angle: 40, Icon: BandIcon, label: "Banda" },
  { angle: 140, Icon: PhoneIcon, label: "Móvil" },
].map((s) => {
  const rad = (s.angle * Math.PI) / 180;
  return { ...s, x: C + Math.cos(rad) * 170, y: C + Math.sin(rad) * 150 };
});

/** Dispositivos orbitando un núcleo biow; las líneas de sincronización se dibujan con el scroll. */
export function DeviceConstellation({ className }: { className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "center center"] });
  const draw = useTransform(scrollYProgress, [0, 1], reduce ? [1, 1] : [0, 1]);

  return (
    <div ref={ref} className={className}>
    <svg viewBox="0 0 480 480" className="h-auto w-full" role="img" aria-label="Wearables sincronizando con biow">
      <defs>
        <radialGradient id="dc-core" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="var(--brand)" stopOpacity="0.35" />
          <stop offset="100%" stopColor="var(--brand)" stopOpacity="0" />
        </radialGradient>
      </defs>

      <ellipse cx={C} cy={C} rx="170" ry="150" fill="none" stroke="var(--border)" strokeDasharray="2 6" />
      <ellipse cx={C} cy={C} rx="110" ry="96" fill="none" stroke="var(--border)" strokeOpacity="0.6" />

      {SATELLITES.map((s, i) => (
        <g key={s.label}>
          <motion.line
            x1={C}
            y1={C}
            x2={s.x}
            y2={s.y}
            stroke="var(--brand)"
            strokeOpacity="0.5"
            strokeWidth="1"
            style={{ pathLength: draw }}
          />
          {!reduce && (
            <motion.circle
              r="2.5"
              fill="var(--brand)"
              initial={{ cx: s.x, cy: s.y, opacity: 0 }}
              animate={{ cx: [s.x, C], cy: [s.y, C], opacity: [0, 1, 0] }}
              transition={{ duration: 2.2, delay: i * 0.55, repeat: Infinity, repeatDelay: 1.2, ease: "easeIn" }}
            />
          )}
        </g>
      ))}

      <circle cx={C} cy={C} r="90" fill="url(#dc-core)" />
      <motion.circle
        cx={C}
        cy={C}
        r="44"
        fill="var(--surface)"
        stroke="var(--brand)"
        strokeOpacity="0.7"
        style={{ transformOrigin: `${C}px ${C}px`, transformBox: "view-box" }}
        animate={reduce ? undefined : { scale: [1, 1.04, 1] }}
        transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
      />
      <text x={C} y={C + 6} textAnchor="middle" fill="var(--text)" fontSize="20" fontWeight="600" letterSpacing="-0.5" fontFamily="var(--font-geist-sans)">
        biow
      </text>

      {SATELLITES.map((s, i) => (
        <motion.g
          key={`sat-${s.label}`}
          animate={reduce ? undefined : { y: [0, -6, 0] }}
          transition={{ duration: 4 + i * 0.6, repeat: Infinity, ease: "easeInOut" }}
        >
          <circle cx={s.x} cy={s.y} r="32" fill="var(--surface-2)" stroke="var(--border)" />
          <g color="var(--text)">
            <s.Icon x={s.x - 16} y={s.y - 16} size={32} />
          </g>
        </motion.g>
      ))}
    </svg>
    </div>
  );
}
