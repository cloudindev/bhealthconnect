"use client";

import { useActionState, useState } from "react";
import { m } from "motion/react";
import { Check, Globe, Loader2, Smartphone } from "lucide-react";
import { useFormStatus } from "react-dom";
import { startConnectAction, type ConnectState } from "@/app/connect/actions";
import { staggerChild, staggerParent } from "@/components/visuals";
import { cn } from "@/lib/utils";
import type { DeviceInfo } from "@/lib/devices";
import { BindingDialog } from "./binding-dialog";
import { DeviceGlyph } from "./device-glyph";

export type GridDevice = Pick<DeviceInfo, "id" | "dataSource" | "name" | "method" | "kind">;

const STATUS: Record<string, { label: string; tone: string }> = {
  CONNECTED: { label: "Conectado", tone: "text-brand" },
  PENDING: { label: "Pendiente", tone: "text-warn" },
  PERMISSION_FAILED: { label: "Revisar permisos", tone: "text-danger" },
  STALLED: { label: "Sin datos recientes", tone: "text-warn" },
  DISCONNECTED: { label: "Desconectado", tone: "text-muted-foreground" },
};

function CardButton({ device, status }: { device: GridDevice; status?: string }) {
  const { pending } = useFormStatus();
  const connected = status === "CONNECTED";
  return (
    <button
      type="submit"
      disabled={pending}
      aria-label={`${connected ? "Reconectar" : "Conectar"} ${device.name}`}
      className={cn(
        "group relative flex w-full items-center gap-4 rounded-2xl border bg-card p-4 text-left transition-all hover:border-brand/40 hover:bg-surface-2/60 focus-visible:border-brand",
        connected && "border-brand/40 bg-brand/5",
      )}
    >
      <DeviceGlyph kind={device.kind} source={device.dataSource} className="size-11 shrink-0" />
      <span className="min-w-0 flex-1">
        <span className="block font-medium">{device.name}</span>
        <span className={cn("flex items-center gap-1.5 text-xs", status ? STATUS[status]?.tone : "text-muted-foreground")}>
          {status ? STATUS[status]?.label : device.method === "api" ? <><Globe className="size-3" /> Desde el navegador</> : <><Smartphone className="size-3" /> Con la app ROOK</>}
        </span>
      </span>
      {pending ? (
        <Loader2 className="size-4 animate-spin text-muted-foreground" />
      ) : connected ? (
        <m.span initial={{ scale: 0 }} animate={{ scale: 1 }} className="grid size-6 place-items-center rounded-full bg-brand text-primary-foreground">
          <Check className="size-3.5" />
        </m.span>
      ) : (
        <span className="text-sm text-muted-foreground transition-colors group-hover:text-foreground">Conectar</span>
      )}
    </button>
  );
}

function ApiCard({ device, status, token, returnTo }: { device: GridDevice; status?: string; token?: string; returnTo: string }) {
  const [state, action] = useActionState<ConnectState, FormData>(startConnectAction, {});
  return (
    <form action={action}>
      <input type="hidden" name="source" value={device.dataSource} />
      <input type="hidden" name="returnTo" value={returnTo} />
      {token && <input type="hidden" name="token" value={token} />}
      <CardButton device={device} status={status} />
      {state.error && <p className="mt-2 px-1 text-xs text-danger" role="alert">{state.error}</p>}
    </form>
  );
}

function AppCard({ device, status, token }: { device: GridDevice; status?: string; token?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <form
        action={() => {
          setOpen(true);
        }}
      >
        <CardButton device={device} status={status} />
      </form>
      <BindingDialog source={device.dataSource} token={token} open={open} onOpenChange={setOpen} />
    </>
  );
}

/** Rejilla de dispositivos: se pueden conectar varios seguidos. */
export function ConnectGrid({
  devices,
  statuses,
  token,
  returnTo,
  disabled,
  columns = 2,
}: {
  devices: GridDevice[];
  statuses: Record<string, string>;
  token?: string;
  returnTo: string;
  disabled?: boolean;
  /** 1 = una columna (p. ej. en columnas estrechas como el onboarding) */
  columns?: 1 | 2;
}) {
  return (
    <m.ul variants={staggerParent} initial="hidden" animate="show" className={cn("grid gap-3", columns === 2 && "sm:grid-cols-2", disabled && "pointer-events-none opacity-50")} aria-disabled={disabled}>
      {devices.map((d) => (
        <m.li key={d.id} variants={staggerChild}>
          {d.method === "api" ? (
            <ApiCard device={d} status={statuses[d.dataSource]} token={token} returnTo={returnTo} />
          ) : (
            <AppCard device={d} status={statuses[d.dataSource]} token={token} />
          )}
        </m.li>
      ))}
    </m.ul>
  );
}
