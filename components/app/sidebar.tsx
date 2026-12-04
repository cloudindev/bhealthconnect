"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronsLeft, LogOut, Menu, Shield } from "lucide-react";
import { Suspense, useEffect, useState } from "react";
import { Logo } from "@/components/brand/logo";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { signOutAction } from "@/lib/auth/actions";
import { cn } from "@/lib/utils";
import type { NavItem } from "./nav";
import { APP_NAV } from "./nav";
import { ADMIN_NAV } from "@/components/admin/nav";
import { DeviceSwitcher, type SwitcherDevice } from "./device-switcher";

// Los iconos son componentes: no pueden cruzar la frontera servidor→cliente, así que
// el layout elige la navegación por clave.
const NAVS = { app: APP_NAV, admin: ADMIN_NAV } as const;

type User = { name: string; email: string; isAdmin: boolean };

function isActive(path: string, href: string, root: string) {
  return href === root ? path === root : path === href || path.startsWith(`${href}/`);
}

function NavList({ items, root, collapsed, onNavigate }: { items: NavItem[]; root: string; collapsed?: boolean; onNavigate?: () => void }) {
  const path = usePathname();
  let lastGroup: string | undefined;
  return (
    <ul className="space-y-0.5">
      {items.map((item) => {
        const active = isActive(path, item.href, root);
        const header = item.group && item.group !== lastGroup && !collapsed ? item.group : null;
        lastGroup = item.group;
        const link = (
          <Link
            href={item.href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={cn(
              "group flex h-9 items-center gap-3 rounded-lg px-2.5 text-sm transition-colors",
              active ? "bg-surface-2 text-foreground" : "text-muted-foreground hover:bg-surface-2/60 hover:text-foreground",
              collapsed && "justify-center px-0",
            )}
          >
            <item.icon className={cn("size-4 shrink-0", active && "text-brand")} aria-hidden />
            {!collapsed && <span className="truncate">{item.label}</span>}
          </Link>
        );
        return (
          <li key={item.href}>
            {header && <p className="mb-1 mt-5 px-2.5 text-[11px] font-medium uppercase tracking-wider text-muted-foreground/70">{header}</p>}
            {collapsed ? (
              <Tooltip>
                <TooltipTrigger asChild>{link}</TooltipTrigger>
                <TooltipContent side="right">{item.label}</TooltipContent>
              </Tooltip>
            ) : (
              link
            )}
          </li>
        );
      })}
    </ul>
  );
}

function UserBlock({ user, collapsed, switchHref, switchLabel }: { user: User; collapsed?: boolean; switchHref?: string; switchLabel?: string }) {
  return (
    <div className="space-y-1 border-t pt-3">
      {switchHref && (
        <Link
          href={switchHref}
          className={cn("flex h-9 items-center gap-3 rounded-lg px-2.5 text-sm text-muted-foreground hover:bg-surface-2/60 hover:text-foreground", collapsed && "justify-center px-0")}
        >
          <Shield className="size-4" aria-hidden />
          {!collapsed && switchLabel}
        </Link>
      )}
      <form action={signOutAction}>
        <button
          type="submit"
          className={cn("flex h-9 w-full items-center gap-3 rounded-lg px-2.5 text-sm text-muted-foreground hover:bg-surface-2/60 hover:text-foreground", collapsed && "justify-center px-0")}
        >
          <LogOut className="size-4" aria-hidden />
          {!collapsed && "Cerrar sesión"}
        </button>
      </form>
      {!collapsed && (
        <div className="px-2.5 pt-2">
          <p className="truncate text-sm">{user.name}</p>
          <p className="truncate text-xs text-muted-foreground">{user.email}</p>
        </div>
      )}
    </div>
  );
}

/** Sidebar colapsable (desktop) + menú lateral (móvil). Reutilizada por app y admin. */
export function Sidebar({
  user,
  nav = "app",
  root = "/app",
  switchHref,
  switchLabel,
  badge,
  devices,
  selectedSource = null,
}: {
  user: User;
  devices?: SwitcherDevice[];
  selectedSource?: string | null;
  nav?: keyof typeof NAVS;
  root?: string;
  switchHref?: string;
  switchLabel?: string;
  badge?: string;
}) {
  const items: NavItem[] = NAVS[nav];
  const [collapsed, setCollapsed] = useState(false);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    setCollapsed(localStorage.getItem("bhc:sidebar") === "1");
  }, []);
  const toggle = () => {
    setCollapsed((c) => {
      localStorage.setItem("bhc:sidebar", c ? "0" : "1");
      return !c;
    });
  };

  return (
    <>
      <aside
        className={cn(
          "sticky top-0 hidden h-dvh shrink-0 flex-col border-r bg-surface/60 px-3 py-4 transition-[width] duration-300 lg:flex",
          collapsed ? "w-[68px]" : "w-60",
        )}
      >
        <div className={cn("mb-4 flex items-center", collapsed ? "justify-center" : "justify-between px-1.5")}>
          {!collapsed && (
            <span className="flex items-center gap-2">
              <Logo href={root} suffix={false} />
              {badge && <span className="rounded-full border px-2 py-0.5 text-[10px] uppercase tracking-wider text-brand">{badge}</span>}
            </span>
          )}
          <button type="button" onClick={toggle} className="rounded-md p-1.5 text-muted-foreground hover:text-foreground" aria-label={collapsed ? "Expandir menú" : "Contraer menú"}>
            <ChevronsLeft className={cn("size-4 transition-transform", collapsed && "rotate-180")} />
          </button>
        </div>
        {devices && !collapsed && (
          <Suspense>
            <DeviceSwitcher devices={devices} selected={selectedSource} />
          </Suspense>
        )}
        <nav className="flex-1 overflow-y-auto" aria-label="Secciones">
          <NavList items={items} root={root} collapsed={collapsed} />
        </nav>
        <UserBlock user={user} collapsed={collapsed} switchHref={switchHref} switchLabel={switchLabel} />
      </aside>

      <div className="sticky top-0 z-40 flex h-14 items-center justify-between border-b px-4 glass lg:hidden">
        <Logo href={root} suffix={false} />
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild>
            <button type="button" className="rounded-md p-2" aria-label="Abrir menú">
              <Menu className="size-5" />
            </button>
          </SheetTrigger>
          <SheetContent side="left" className="w-72 bg-surface p-4">
            <SheetTitle className="sr-only">Menú</SheetTitle>
            <div className="mb-4 px-1.5">
              <Logo href={root} suffix={false} />
            </div>
            {devices && (
              <Suspense>
                <DeviceSwitcher devices={devices} selected={selectedSource} onPick={() => setOpen(false)} />
              </Suspense>
            )}
            <NavList items={items} root={root} onNavigate={() => setOpen(false)} />
            <div className="mt-6">
              <UserBlock user={user} switchHref={switchHref} switchLabel={switchLabel} />
            </div>
          </SheetContent>
        </Sheet>
      </div>
    </>
  );
}
