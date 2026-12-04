# Sistema de diseño

Página viva: `/_design` (solo en desarrollo).

## Principios
Oscuro único, elegante y minimalista: mucho espacio negativo, retícula de 12 columnas y contenido máximo de 1200 px (`.container-site`). Bordes de 1 px, radios de 16–24 px, glass mínimo (`.glass`) solo en la navbar y los modales, y sombras con color de marca muy difuminadas (`shadow-glow`).

## Tokens (`app/globals.css`)
| Token | Valor | Uso |
|---|---|---|
| `--bg` | `#07090B` | fondo |
| `--surface` / `--surface-2` | `#0E1114` / `#14181C` | tarjetas / popovers |
| `--border` | `#1F252B` | bordes de 1 px |
| `--text` / `--muted` | `#E8EAED` / `#8B949E` | texto |
| `--brand` / `--brand-2` | `#3DDBB8` / `#6EA8FF` | acento (ajustable a la marca biow) |
| `--warn` / `--danger` | `#F5B454` / `#FF6B6B` | estados |

Los tokens shadcn (`--primary`, `--card`, `--ring`…) apuntan a estos. En Tailwind: `bg-surface`, `text-brand`, `border-border`, etc.

## Tipografía
Geist para la UI y Geist Mono para cifras (`font-mono tabular`). Titulares grandes con tracking negativo (`h1–h3` ya lo traen).

## Movimiento
- `motion/react` con `MotionConfig reducedMotion="user"`. Cada visual usa además `useReducedMotion()` y pasa a una versión estática.
- La CSS global anula animaciones y transiciones con `prefers-reduced-motion: reduce`.
- Solo se animan `transform`, `opacity` y `pathLength` (sin layout shift).

## Visuales (`components/visuals`)
`PulseOrb`, `SignalWaves`, `DeviceConstellation`, `SyncFlow`, `BiowDevice`, `SleepArc`, `HeartLine`, `StepRings`, `SuccessCheck`, `CursorGlow` y `Reveal`. Son SVG inline sin rásteres.
