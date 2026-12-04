"use client";

import { useCallback, useEffect, useState, useTransition } from "react";
import { FileText, Loader2, MoreHorizontal, Pencil, Plus, Unlink } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { BiowIcon } from "@/components/visuals/biow-icon";
import { unlinkBiowAction } from "@/app/app/biow/actions";
import { BiowForm } from "./biow-form";
import { callAction } from "@/lib/actions/call";

export type BiowView = {
  id: string;
  serialNumber: string;
  model: string | null;
  nickname: string | null;
  purchasedAt: string | null;
  status: "PENDING_VERIFICATION" | "ACTIVE" | "REJECTED" | "UNLINKED";
  rejectReason: string | null;
  hasProof: boolean;
  linkedAt: string;
};

const STATUS = {
  PENDING_VERIFICATION: { label: "Pendiente de verificación", variant: "outline" },
  ACTIVE: { label: "Verificado", variant: "default" },
  REJECTED: { label: "No verificado", variant: "destructive" },
  UNLINKED: { label: "Desvinculado", variant: "secondary" },
} as const;

const fmt = new Intl.DateTimeFormat("es-ES", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

export function BiowCard({ d }: { d: BiowView }) {
  const [edit, setEdit] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [pending, start] = useTransition();
  const s = STATUS[d.status];
  const onSaved = useCallback((m?: string) => {
    setEdit(false);
    toast.success(m ?? "Guardado");
  }, []);

  return (
    <article className="glass relative flex gap-5 overflow-hidden rounded-3xl p-5 sm:p-6" aria-label={`biow ${d.serialNumber}`}>
      <BiowIcon className="size-20 sm:size-24" stroke={4.5} active={d.status === "ACTIVE"} />
      <div className="min-w-0 flex-1 space-y-2">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="truncate font-medium">{d.nickname || d.model || "biow"}</h3>
            <p className="font-mono text-sm tracking-wider text-muted-foreground">{d.serialNumber}</p>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" aria-label={`Opciones de ${d.serialNumber}`}>
                {pending ? <Loader2 className="size-4 animate-spin" /> : <MoreHorizontal className="size-4" />}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onSelect={() => setEdit(true)}>
                <Pencil className="size-4" /> Editar
              </DropdownMenuItem>
              {d.hasProof && (
                <DropdownMenuItem asChild>
                  <a href={`/app/dispositivos/biow/${d.id}/prueba`} target="_blank" rel="noopener noreferrer">
                    <FileText className="size-4" /> Ver prueba de compra
                  </a>
                </DropdownMenuItem>
              )}
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive" onSelect={() => setConfirm(true)}>
                <Unlink className="size-4" /> Desvincular
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        <Badge variant={s.variant}>{s.label}</Badge>
        <dl className="grid grid-cols-2 gap-x-4 gap-y-1 pt-1 text-xs text-muted-foreground">
          {d.model && (
            <>
              <dt>Modelo</dt>
              <dd className="text-foreground/80">{d.model}</dd>
            </>
          )}
          {d.purchasedAt && (
            <>
              <dt>Compra</dt>
              <dd className="text-foreground/80">{fmt.format(new Date(d.purchasedAt))}</dd>
            </>
          )}
          <dt>Prueba de compra</dt>
          <dd className="text-foreground/80">{d.hasProof ? "Subida" : "Sin subir"}</dd>
        </dl>
        {d.status === "REJECTED" && (
          <p className="rounded-xl border border-danger/30 bg-danger/10 px-3 py-2 text-xs text-danger">
            {d.rejectReason ?? "No hemos podido validar la prueba de compra."} Sube otra desde Editar.
          </p>
        )}
        {d.status === "PENDING_VERIFICATION" && !d.hasProof && (
          <button type="button" onClick={() => setEdit(true)} className="text-xs text-brand hover:underline">
            Sube la prueba de compra para verificarlo
          </button>
        )}
      </div>

      <Dialog open={edit} onOpenChange={setEdit}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Editar biow</DialogTitle>
            <DialogDescription>Actualiza los datos o sube una nueva prueba de compra.</DialogDescription>
          </DialogHeader>
          <BiowForm
            mode="edit"
            defaults={{ id: d.id, serial: d.serialNumber, model: d.model, nickname: d.nickname, purchasedAt: d.purchasedAt?.slice(0, 10) ?? null, hasProof: d.hasProof }}
            onDone={onSaved}
          />
        </DialogContent>
      </Dialog>

      <Dialog open={confirm} onOpenChange={setConfirm}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>¿Desvincular este biow?</DialogTitle>
            <DialogDescription>
              Se quitará de tu cuenta y se borrará la prueba de compra. Podrás volver a vincularlo con su número de serie.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setConfirm(false)}>
              Cancelar
            </Button>
            <Button
              variant="destructive"
              disabled={pending}
              onClick={() =>
                start(async () => {
                  const r = await callAction(() => unlinkBiowAction(d.id));
                  setConfirm(false);
                  if (r.ok) toast.success("biow desvinculado");
                  else toast.error(r.error ?? "Algo ha fallado");
                })
              }
            >
              Desvincular
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </article>
  );
}

export function AddBiowButton({ defaultOpen = false, first = false }: { defaultOpen?: boolean; first?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  const router = useRouter();
  const pathname = usePathname();
  // ?biow=new abre el formulario una sola vez: lo quitamos de la URL para que no
  // se reabra al recargar la página.
  useEffect(() => {
    if (defaultOpen) router.replace(pathname, { scroll: false });
  }, [defaultOpen, pathname, router]);
  const onDone = useCallback((m?: string) => {
    setOpen(false);
    toast.success(m ?? "biow vinculado");
  }, []);
  return (
    <>
      <Button variant={first ? "default" : "outline"} className="rounded-full" onClick={() => setOpen(true)}>
        <Plus className="size-4" /> {first ? "Vincular mi biow" : "Añadir otro biow"}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Vincular un biow</DialogTitle>
            <DialogDescription>Introduce el número de serie. La prueba de compra es opcional, pero nos permite verificarlo.</DialogDescription>
          </DialogHeader>
          <BiowForm mode="create" onDone={onDone} />
        </DialogContent>
      </Dialog>
    </>
  );
}
