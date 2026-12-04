import {
  Activity,
  BarChart3,
  Database,
  HeartPulse,
  Home,
  Moon,
  Scale,
  Settings,
  ShieldCheck,
  Watch,
  type LucideIcon,
} from "lucide-react";

export type NavItem = { href: string; label: string; icon: LucideIcon; group?: string };

export const APP_NAV: NavItem[] = [
  { href: "/app", label: "Inicio", icon: Home },
  { href: "/app/sueno", label: "Sueño", icon: Moon, group: "Métricas" },
  { href: "/app/corazon", label: "Corazón", icon: HeartPulse, group: "Métricas" },
  { href: "/app/actividad", label: "Actividad", icon: Activity, group: "Métricas" },
  { href: "/app/cuerpo", label: "Cuerpo", icon: Scale, group: "Métricas" },
  { href: "/app/evolucion", label: "Evolución", icon: BarChart3, group: "Métricas" },
  { href: "/app/datos", label: "Datos en bruto", icon: Database, group: "Cuenta" },
  { href: "/app/dispositivos", label: "Dispositivos", icon: Watch, group: "Cuenta" },
  { href: "/app/ajustes", label: "Ajustes", icon: Settings, group: "Cuenta" },
  { href: "/app/privacidad", label: "Privacidad", icon: ShieldCheck, group: "Cuenta" },
];
