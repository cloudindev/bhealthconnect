import { Activity, AlertTriangle, BarChart3, Cpu, LayoutDashboard, Mail, ScrollText, Users } from "lucide-react";
import type { NavItem } from "@/components/app/nav";

export const ADMIN_NAV: NavItem[] = [
  { href: "/admin", label: "Resumen", icon: LayoutDashboard },
  { href: "/admin/usuarios", label: "Usuarios", icon: Users, group: "Gestión" },
  { href: "/admin/invitaciones", label: "Invitaciones", icon: Mail, group: "Gestión" },
  { href: "/admin/biow", label: "Dispositivos biow", icon: Cpu, group: "Gestión" },
  { href: "/admin/incidencias", label: "Incidencias", icon: AlertTriangle, group: "Operación" },
  { href: "/admin/analitica", label: "Analítica", icon: BarChart3, group: "Operación" },
  { href: "/admin/integracion", label: "Integración", icon: Activity, group: "Operación" },
  { href: "/admin/auditoria", label: "Auditoría", icon: ScrollText, group: "Operación" },
];
