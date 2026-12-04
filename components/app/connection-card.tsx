"use client";

import { useState, useTransition } from "react";
import { Check, Loader2, MoreHorizontal, Pencil, Smartphone, Star, Trash2, Unplug, Watch } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { DeviceGlyph } from "@/components/connect/device-glyph";
import { disconnectAction, removeConnectionAction, renameConnectionAction, setPrimaryAction } from "@/app/app/(main)/dispositivos/actions";
import { callAction } from "@/lib/actions/call";
import type { DeviceInfo } from "@/lib/devices";
import { cn } from "@/lib/utils";

export type ConnectionView = {
  id: string;
  dataSource: string;
  nickname: string | null;
  status: string;
  isPrimary: boolean;
  lastDataAt: string | null;
  connectedAt: string | null;
  lastError: string | null;
  kind: DeviceInfo["kind"];
  /** Aparatos que envían datos por esta conexión (p. ej. "iPhone de Ana") */
  deviceNames: string[];
  /** Tipo de aparato: "iPhone", "iPhone y Apple Watch", "Reloj"… */
  hardware: string;
};

const STATUS: Record<string, { label: string; dot: string; badge: "default" | "outline" | "destructive" | "secondary" }> = {
  CONNECTED: { label: "Conectado", dot: "bg-brand", badge: "default" },
  PENDING: { label: "Pendiente", dot: "bg-warn", badge: "outline" },
  PERMISSION_FAILED: { label: "Permisos revocados", dot: "bg-danger", badge: "destructive" },
  STALLED: { label: "Sin sincronizar", dot: "bg-warn", badge: "outline" },
  DISCONNECTED: { label: "Desconectado", dot: "bg-muted-foreground", badge: "secondary" },
};

function relative(iso: string | null): string {
  if (!iso) return "Sin datos todavía";
  const diff = Date.now() - new Date(iso).getTime();
  const h = Math.round(diff / 3_600_000);
  if (h < 1) return "Hace menos de una hora";
  if (h < 24) return `Hace ${h} h`;
  return `Hace ${Math.round(h / 24)} d`;
}

export function ConnectionCard({ c, reconnect }: { c: ConnectionView; reconnect: React.ReactNode }) {
  const [renaming, setRenaming] = useState(false);
  const [confirm, setConfirm] = useState<null | "disconnect" | "remove">(null);
  const [name, setName] = useState(c.nickname ?? "");
  const [pending, start] = useTransition();
  const s = STATUS[c.status] ?? STATUS.DISCONNECTED;
  const live = c.status === "CONNECTED";

  const run = (fn: () => Promise<{ ok: boolean; error?: string }>, ok: string) =>
    start(async () => {
      const r = await callAction(fn);
      if (r.ok) toast.success(ok);
      else toast.error(r.error ?? "Algo ha fallado");
    });

  return (
    <div className={cn("rounded-2xl border bg-card p-5", c.isPrimary && "border-brand/40")}>
      <div className="flex items-start gap-4">
        <DeviceGlyph kind={c.kind} source={c.dataSource} className="size-12 shrink-0" />
        <div className="min-w-0 flex-1">
          {renaming ? (
            <form
              className="flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                run(() => renameConnectionAction(c.id, name), "Nombre actualizado");
                setRenaming(false);
              }}
            >
              <Input autoFocus value={name} onChange={(e) => setName(e.target.value)} maxLength={60} placeholder={`Mi ${c.dataSource}`} aria-label="Apodo" className="h-9" />
              <Button type="submit" size="icon" aria-label="Guardar">
                <Check className="size-4" />
              </Button>
            </form>
          ) : (
            <p className="truncate font-medium">{c.nickname || c.dataSource}</p>
          )}
          <p className="mt-0.5 text-sm text-muted-foreground">
            {c.nickname ? `${c.dataSource} · ` : ""}
            {c.hardware && <span className="text-foreground/80">{c.hardware}</span>}
            {c.hardware ? " · " : ""}
            {relative(c.lastDataAt)}
          </p>
          {c.deviceNames.length > 0 && (
            <p className="mt-2 flex flex-wrap gap-1.5" aria-label="Aparatos">
              {c.deviceNames.map((n) => (
                <span key={n} className="inline-flex items-center gap-1 rounded-full border bg-surface-2/60 px-2 py-0.5 text-xs text-muted-foreground">
                  {/watch|reloj/i.test(n) ? <Watch className="size-3" aria-hidden /> : <Smartphone className="size-3" aria-hidden />}
                  {n}
                </span>
              ))}
            </p>
          )}
        </div>
        {/* Estado y «Principal» a la derecha: tarjeta más baja */}
        <div className="flex shrink-0 flex-col items-end gap-1.5 pt-1 sm:flex-row sm:items-center sm:gap-2.5">
          <span className="flex items-center gap-2">
            <span className="relative flex size-2">
              {live && <span className={cn("absolute inline-flex size-full animate-ping rounded-full opacity-60 motion-reduce:animate-none", s.dot)} />}
              <span className={cn("relative inline-flex size-2 rounded-full", s.dot)} />
            </span>
            <span className="text-sm">{s.label}</span>
          </span>
          {c.isPrimary && (
            <Badge variant="outline" className="border-brand/40 text-brand">
              Principal
            </Badge>
          )}
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" aria-label={`Acciones de ${c.dataSource}`} disabled={pending}>
              {pending ? <Loader2 className="size-4 animate-spin" /> : <MoreHorizontal className="size-4" />}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onSelect={() => setRenaming(true)}>
              <Pencil className="size-4" /> Renombrar
            </DropdownMenuItem>
            {live && !c.isPrimary && (
              <DropdownMenuItem onSelect={() => run(() => setPrimaryAction(c.id), `${c.dataSource} es ahora tu fuente principal`)}>
                <Star className="size-4" /> Marcar como principal
              </DropdownMenuItem>
            )}
            <DropdownMenuSeparator />
            {c.status !== "DISCONNECTED" && (
              <DropdownMenuItem onSelect={() => setConfirm("disconnect")}>
                <Unplug className="size-4" /> Desconectar
              </DropdownMenuItem>
            )}
            <DropdownMenuItem variant="destructive" onSelect={() => setConfirm("remove")}>
              <Trash2 className="size-4" /> Eliminar
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {!live && reconnect && <div className="mt-4 flex justify-end">{reconnect}</div>}
      {c.lastError && c.status !== "CONNECTED" && <p className="mt-3 text-xs text-muted-foreground">{c.lastError}</p>}

      <Dialog open={confirm !== null} onOpenChange={(o) => !o && setConfirm(null)}>
        <DialogContent className="rounded-3xl">
          <DialogHeader>
            <DialogTitle>
              {confirm === "remove" ? "¿Eliminar" : "¿Desconectar"} {c.dataSource}?
            </DialogTitle>
            <DialogDescription>
              {confirm === "remove"
                ? "Revocaremos el acceso, quitaremos el dispositivo de tu cuenta y borraremos todos sus datos. No se puede deshacer."
                : "Dejaremos de recibir datos nuevos y revocaremos el acceso. Tu histórico se conserva. Puedes volver a conectarlo cuando quieras."}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirm(null)}>
              Cancelar
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                const action = confirm;
                setConfirm(null);
                if (action === "remove") run(() => removeConnectionAction(c.id), `${c.dataSource} eliminado`);
                else run(() => disconnectAction(c.id), `${c.dataSource} desconectado`);
              }}
            >
              {confirm === "remove" ? "Eliminar" : "Desconectar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
