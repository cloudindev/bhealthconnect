"use client";

import { useActionState } from "react";
import { RefreshCw } from "lucide-react";
import { useFormStatus } from "react-dom";
import { Button } from "@/components/ui/button";
import { startConnectAction, type ConnectState } from "@/app/connect/actions";

function Inner() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="sm" variant="outline" className="rounded-full" disabled={pending}>
      <RefreshCw className={pending ? "size-3.5 animate-spin" : "size-3.5"} /> Reconectar
    </Button>
  );
}

export function ReconnectButton({ source }: { source: string }) {
  const [state, action] = useActionState<ConnectState, FormData>(startConnectAction, {});
  return (
    <form action={action} className="flex items-center gap-2">
      <input type="hidden" name="source" value={source} />
      <input type="hidden" name="returnTo" value="/app/dispositivos" />
      <Inner />
      {state.error && <span className="text-xs text-danger">{state.error}</span>}
    </form>
  );
}
