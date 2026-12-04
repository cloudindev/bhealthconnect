"use client";

import { useActionState, useState, useTransition } from "react";
import { FileUp, Loader2, Send } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { inviteCsvAction, inviteOneAction, previewCsvAction, resendInviteAction, revokeInviteAction, type InviteFormState } from "@/app/admin/invitaciones/actions";
import { FormMessage, SubmitButton } from "@/components/auth/form-bits";

type Preview = Awaited<ReturnType<typeof previewCsvAction>>;

export function InviteForms() {
  const [state, action] = useActionState<InviteFormState, FormData>(inviteOneAction, {});
  const [csv, setCsv] = useState("");
  const [preview, setPreview] = useState<Preview | null>(null);
  const [pending, start] = useTransition();

  return (
    <Tabs defaultValue="one" className="rounded-3xl border bg-card p-6">
      <TabsList>
        <TabsTrigger value="one">Individual</TabsTrigger>
        <TabsTrigger value="csv">CSV</TabsTrigger>
      </TabsList>
      <TabsContent value="one" className="mt-5">
        <form action={action} className="grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
          <div className="space-y-2">
            <Label htmlFor="inv-email">Email</Label>
            <Input id="inv-email" name="email" type="email" required placeholder="persona@email.com" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="inv-name">Nombre (opcional)</Label>
            <Input id="inv-name" name="name" placeholder="Ana García" />
          </div>
          <SubmitButton className="sm:w-auto sm:px-6">
            <Send className="size-4" /> Invitar
          </SubmitButton>
        </form>
        <div className="mt-4">
          <FormMessage error={state.error} message={state.message} />
        </div>
      </TabsContent>
      <TabsContent value="csv" className="mt-5 space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <Button asChild variant="outline" size="sm">
            <label className="cursor-pointer">
              <FileUp className="size-4" /> Cargar fichero .csv
              <input
                type="file"
                accept=".csv,text/csv"
                className="sr-only"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (f) setCsv(await f.text());
                }}
              />
            </label>
          </Button>
          <span className="text-xs text-muted-foreground">Formato: <code className="font-mono">email,name</code> — una persona por línea, cabecera opcional.</span>
        </div>
        <Textarea value={csv} onChange={(e) => (setCsv(e.target.value), setPreview(null))} rows={6} placeholder={"email,name\nana@email.com,Ana García"} className="font-mono text-xs" aria-label="Contenido CSV" />
        <div className="flex gap-2">
          <Button variant="outline" disabled={!csv || pending} onClick={() => start(async () => setPreview(await previewCsvAction(csv)))}>
            Previsualizar
          </Button>
          <Button
            disabled={!preview?.rows.length || pending}
            onClick={() =>
              start(async () => {
                const r = await inviteCsvAction(csv);
                if (r.ok) {
                  toast.success(r.message);
                  setCsv("");
                  setPreview(null);
                } else toast.error(r.error);
              })
            }
          >
            {pending && <Loader2 className="size-4 animate-spin" />} Enviar {preview?.rows.length ?? 0} invitaciones
          </Button>
        </div>
        {preview && (
          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-2xl border p-4">
              <p className="mb-2 text-sm font-medium">{preview.rows.length} válidas</p>
              <ul className="max-h-48 space-y-1 overflow-auto font-mono text-xs text-muted-foreground">
                {preview.rows.map((r) => (
                  <li key={r.email}>
                    {r.email}
                    {r.name ? ` · ${r.name}` : ""}
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-2xl border p-4">
              <p className="mb-2 text-sm font-medium">{preview.errors.length} con errores</p>
              <ul className="max-h-48 space-y-1 overflow-auto font-mono text-xs text-danger">
                {preview.errors.map((e) => (
                  <li key={e.line}>
                    L{e.line}: {e.value} — {e.error}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </TabsContent>
    </Tabs>
  );
}

export function InviteRowActions({ id, canResend, canRevoke }: { id: string; canResend: boolean; canRevoke: boolean }) {
  const [pending, start] = useTransition();
  const run = (fn: () => Promise<InviteFormState>) =>
    start(async () => {
      const r = await fn();
      if (r.ok) toast.success(r.message);
      else toast.error(r.error);
    });
  return (
    <div className="flex justify-end gap-1">
      {canResend && (
        <Button size="sm" variant="ghost" disabled={pending} onClick={() => run(() => resendInviteAction(id))}>
          Reenviar
        </Button>
      )}
      {canRevoke && (
        <Button size="sm" variant="ghost" className="text-danger" disabled={pending} onClick={() => run(() => revokeInviteAction(id))}>
          Revocar
        </Button>
      )}
    </div>
  );
}
