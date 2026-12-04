"use client";

import { useState, useTransition } from "react";
import { Check, Loader2, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { reviewBiowAction } from "@/app/admin/biow/actions";
import { callAction } from "@/lib/actions/call";

export function BiowReview({ id, serial, status }: { id: string; serial: string; status: string }) {
  const [pending, start] = useTransition();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const run = (decision: "verify" | "reject") =>
    start(async () => {
      const r = await callAction(() => reviewBiowAction(id, decision, decision === "reject" ? reason : undefined));
      setOpen(false);
      if (r.ok) toast.success(decision === "verify" ? `${serial} verificado` : `${serial} rechazado`);
      else toast.error(r.error ?? "Algo ha fallado");
    });
  if (status === "UNLINKED") return null;
  return (
    <div className="flex justify-end gap-1">
      {status !== "ACTIVE" && (
        <Button size="sm" variant="outline" disabled={pending} onClick={() => run("verify")} aria-label={`Verificar ${serial}`}>
          {pending ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />} Verificar
        </Button>
      )}
      {status !== "REJECTED" && (
        <Button size="sm" variant="ghost" disabled={pending} onClick={() => setOpen(true)} aria-label={`Rechazar ${serial}`}>
          <X className="size-4" /> Rechazar
        </Button>
      )}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Rechazar {serial}</DialogTitle>
            <DialogDescription>El usuario recibirá un email con el motivo y podrá subir otra prueba.</DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor={`reason-${id}`}>Motivo</Label>
            <Textarea id={`reason-${id}`} value={reason} maxLength={300} onChange={(e) => setReason(e.target.value)} placeholder="La imagen no es legible…" />
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <Button variant="destructive" disabled={pending} onClick={() => run("reject")}>
              Rechazar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
