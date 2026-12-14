"use client";

import { useState, useTransition } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { callAction } from "@/lib/actions/call";
import {
  adminDeleteAccountAction,
  importHistoryAction,
  reprocessRawAction,
  reprocessUserAction,
  resolveIncidentAction,
  sendReconnectAction,
  setDisabledAction,
  setRoleAction,
  type AdminResult,
} from "@/app/admin/actions";

type Act =
  | { kind: "role"; id: string; role: "ADMIN" | "USER" }
  | { kind: "disable"; id: string; disabled: boolean }
  | { kind: "reconnect"; id: string }
  | { kind: "resolve"; id: string }
  | { kind: "reprocessRaw"; id: string }
  | { kind: "reprocessUser"; id: string }
  | { kind: "importHistory"; id: string };

function run(a: Act): Promise<AdminResult> {
  switch (a.kind) {
    case "role":
      return setRoleAction(a.id, a.role);
    case "disable":
      return setDisabledAction(a.id, a.disabled);
    case "reconnect":
      return sendReconnectAction(a.id);
    case "resolve":
      return resolveIncidentAction(a.id);
    case "reprocessRaw":
      return reprocessRawAction(a.id);
    case "reprocessUser":
      return reprocessUserAction(a.id);
    case "importHistory":
      return importHistoryAction(a.id);
  }
}

/** Botón de acción de admin con estado y toast. */
export function AdminAction({ action, children, variant = "outline" }: { action: Act; children: React.ReactNode; variant?: "outline" | "ghost" | "destructive" | "default" }) {
  const [pending, start] = useTransition();
  return (
    <Button
      size="sm"
      variant={variant}
      disabled={pending}
      onClick={() =>
        start(async () => {
          const r = await callAction(() => run(action));
          if (r.ok) toast.success(r.message ?? "Hecho");
          else toast.error(r.error ?? "Algo ha fallado");
        })
      }
    >
      {pending && <Loader2 className="size-4 animate-spin" />}
      {children}
    </Button>
  );
}

export function AdminDeleteUser({ id, email }: { id: string; email: string }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [pending, start] = useTransition();
  return (
    <>
      <Button size="sm" variant="destructive" onClick={() => setOpen(true)}>
        Eliminar cuenta
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Eliminar la cuenta de {email}</DialogTitle>
            <DialogDescription>Revoca en ROOK, borra todos sus datos y archivos y le envía un email de confirmación. No se puede deshacer.</DialogDescription>
          </DialogHeader>
          <Input aria-label="Escribe el email para confirmar" placeholder={email} value={text} onChange={(e) => setText(e.target.value)} />
          <DialogFooter>
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <Button
              variant="destructive"
              disabled={pending || text.trim().toLowerCase() !== email}
              onClick={() =>
                start(async () => {
                  const r = await callAction(() => adminDeleteAccountAction(id, text));
                  if (r.ok) {
                    toast.success(r.message ?? "Eliminada");
                    window.location.assign("/admin/usuarios");
                  } else toast.error(r.error ?? "Algo ha fallado");
                })
              }
            >
              {pending && <Loader2 className="size-4 animate-spin" />} Eliminar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
