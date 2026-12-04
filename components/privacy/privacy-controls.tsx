"use client";

import { useState, useTransition } from "react";
import { Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { deleteAccountAction, setConsentScopeAction } from "@/app/app/(main)/privacidad/actions";
import { callAction } from "@/lib/actions/call";

export function ConsentToggle({ scope, label, description, enabled, required }: { scope: string; label: string; description: string; enabled: boolean; required: boolean }) {
  const [on, setOn] = useState(enabled);
  const [confirm, setConfirm] = useState(false);
  const [pending, start] = useTransition();
  const apply = (value: boolean) =>
    start(async () => {
      const r = await callAction(() => setConsentScopeAction(scope, value));
      if (r.ok) {
        setOn(value);
        toast.success(r.message ?? "Guardado");
      } else toast.error(r.error ?? "Algo ha fallado");
    });
  return (
    <div className="flex items-start justify-between gap-6 rounded-2xl border p-4">
      <div>
        <p className="text-sm font-medium">
          {label} {required && <span className="text-xs font-normal text-muted-foreground">(necesario para conectar wearables)</span>}
        </p>
        <p className="mt-1 text-xs text-muted-foreground">{description}</p>
      </div>
      <div className="flex items-center gap-2">
        {pending && <Loader2 className="size-4 animate-spin text-muted-foreground" aria-hidden />}
        <Switch checked={on} disabled={pending} aria-label={label} onCheckedChange={(v) => (!v && required ? setConfirm(true) : apply(v))} />
      </div>
      <Dialog open={confirm} onOpenChange={setConfirm}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>¿Retirar este consentimiento?</DialogTitle>
            <DialogDescription>Desconectaremos todos tus wearables y dejaremos de recibir datos. Los datos ya guardados seguirán disponibles hasta que elimines la cuenta.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setConfirm(false)}>
              Cancelar
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                setConfirm(false);
                apply(false);
              }}
            >
              Retirar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export function DeleteAccount() {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <>
      <Button variant="destructive" className="rounded-full" onClick={() => setOpen(true)}>
        <Trash2 className="size-4" /> Eliminar mi cuenta
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Eliminar tu cuenta</DialogTitle>
            <DialogDescription>
              Revocaremos el acceso a tus wearables en ROOK y borraremos tus datos, tus dispositivos biow y los archivos que subiste. No se puede deshacer. Si quieres conservar una copia, descarga antes tus datos.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="confirm-delete">Escribe ELIMINAR para confirmar</Label>
            <Input id="confirm-delete" value={text} onChange={(e) => setText(e.target.value)} autoComplete="off" />
            {error && (
              <p className="text-xs text-danger" role="alert">
                {error}
              </p>
            )}
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <Button
              variant="destructive"
              disabled={pending || text.trim().toUpperCase() !== "ELIMINAR"}
              onClick={() =>
                start(async () => {
                  setError(null);
                  const r = await callAction(() => deleteAccountAction(text));
                  if (r && !r.ok) setError(r.error ?? "Algo ha fallado");
                })
              }
            >
              {pending && <Loader2 className="size-4 animate-spin" />} Eliminar definitivamente
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
