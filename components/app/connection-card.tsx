"use client";

import { useState, useTransition } from "react";
import { Check, Loader2, MoreHorizontal, Pencil, Star, Unplug } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { DeviceGlyph } from "@/components/connect/device-glyph";
import { disconnectAction, renameConnectionAction, setPrimaryAction } from "@/app/app/(main)/dispositivos/actions";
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
  const [confirm, setConfirm] = useState(false);
  const [name, setName] = useState(c.nickname ?? "");
  const [pending, start] = useTransition();
  const s = STATUS[c.status] ?? STATUS.DISCONNECTED;
  const live = c.status === "CONNECTED";

  const run = (fn: () => Promise<{ ok: boolean; error?: string }>, ok: string) =>
    start(async () => {
      const r = await fn();
      if (r.ok) toast.success(ok);
      else toast.error(r.error ?? "Algo ha fallado");
    });

  return (
    <div className={cn("rounded-2xl border bg-card p-5", c.isPrimary && "border-brand/40")}>
      <div className="flex items-start gap-4">
        <DeviceGlyph kind={c.kind} className="size-12 shrink-0" />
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
            {relative(c.lastDataAt)}
          </p>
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
            {c.status !== "DISCONNECTED" && (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuItem variant="destructive" onSelect={() => setConfirm(true)}>
                  <Unplug className="size-4" /> Desconectar
                </DropdownMenuItem>
              </>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="relative flex size-2">
            {live && <span className={cn("absolute inline-flex size-full animate-ping rounded-full opacity-60 motion-reduce:animate-none", s.dot)} />}
            <span className={cn("relative inline-flex size-2 rounded-full", s.dot)} />
          </span>
          <span className="text-sm">{s.label}</span>
          {c.isPrimary && (
            <Badge variant="outline" className="ml-1 border-brand/40 text-brand">
              Principal
            </Badge>
          )}
        </div>
        {!live && reconnect}
      </div>
      {c.lastError && c.status !== "CONNECTED" && <p className="mt-3 text-xs text-muted-foreground">{c.lastError}</p>}

      <Dialog open={confirm} onOpenChange={setConfirm}>
        <DialogContent className="rounded-3xl">
          <DialogHeader>
            <DialogTitle>¿Desconectar {c.dataSource}?</DialogTitle>
            <DialogDescription>Dejaremos de recibir datos nuevos y revocaremos el acceso. Tu histórico se conserva. Puedes volver a conectarlo cuando quieras.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirm(false)}>
              Cancelar
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                setConfirm(false);
                run(() => disconnectAction(c.id), `${c.dataSource} desconectado`);
              }}
            >
              Desconectar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
