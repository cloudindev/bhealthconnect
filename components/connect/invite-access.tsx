"use client";

import Link from "next/link";
import { useActionState } from "react";
import { KeyRound, Mail, ScanLine } from "lucide-react";
import { FormMessage, SubmitButton } from "@/components/auth/form-bits";
import { Button } from "@/components/ui/button";
import { inviteAccessAction, type AccessState } from "@/app/connect/[token]/actions";

export function InviteAccess({ token }: { token: string }) {
  const [state, action] = useActionState<AccessState, FormData>(inviteAccessAction, {});
  return (
    <div className="space-y-4">
      <FormMessage error={state.error} message={state.message} />
      {!state.ok && (
        <div className="grid gap-3 sm:grid-cols-2">
          <form action={action}>
            <input type="hidden" name="token" value={token} />
            <input type="hidden" name="kind" value="password" />
            <SubmitButton variant="outline">
              <KeyRound className="size-4" /> Crear contraseña
            </SubmitButton>
          </form>
          <form action={action}>
            <input type="hidden" name="token" value={token} />
            <input type="hidden" name="kind" value="magic" />
            <SubmitButton variant="outline">
              <Mail className="size-4" /> Entrar con enlace mágico
            </SubmitButton>
          </form>
        </div>
      )}
      <Button asChild className="h-11 w-full rounded-full">
        <Link href="/entrar?next=%2Fapp%2Fdispositivos%3Fbiow%3Dnew">
          <ScanLine className="size-4" /> Vincular mi biow
        </Link>
      </Button>
      <p className="text-center text-xs text-muted-foreground">Para vincular tu biow necesitas entrar en tu cuenta.</p>
    </div>
  );
}
