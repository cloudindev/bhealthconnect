"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useOptimistic, useTransition } from "react";
import { Layers, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { DeviceGlyph } from "@/components/connect/device-glyph";
import { setSourceAction } from "@/app/app/(main)/source-actions";
import { callAction } from "@/lib/actions/call";
import type { DeviceInfo } from "@/lib/devices";
import { cn } from "@/lib/utils";

export type SwitcherDevice = { source: string; kind: DeviceInfo["kind"]; status: string; isPrimary: boolean };

/** Selector de dispositivo bajo el logo: filtra todo el panel por el dispositivo elegido. */
export function DeviceSwitcher({ devices, selected, onPick }: { devices: SwitcherDevice[]; selected: string | null; onPick?: () => void }) {
  const router = useRouter();
  const path = usePathname();
  const sp = useSearchParams();
  const [pending, start] = useTransition();
  const [current, setCurrent] = useOptimistic(sp.get("source") ?? selected);

  const pick = (source: string | null) =>
    start(async () => {
      setCurrent(source);
      const r = await callAction(() => setSourceAction(source));
      if (!r.ok) return void toast.error(r.error ?? "Algo ha fallado");
      onPick?.();
      // Un ?source= en la URL tendría prioridad sobre lo elegido: lo quitamos
      if (sp.has("source")) {
        const next = new URLSearchParams(sp);
        next.delete("source");
        router.replace(`${path}${next.size ? `?${next}` : ""}`, { scroll: false });
      }
    });

  const item = (key: string | null, label: string, icon: React.ReactNode, extra?: React.ReactNode) => {
    const active = current === key;
    return (
      <li key={key ?? "all"}>
        <button
          type="button"
          role="radio"
          aria-checked={active}
          disabled={pending}
          onClick={() => !active && pick(key)}
          className={cn(
            "flex h-9 w-full items-center gap-2.5 rounded-lg px-2.5 text-left text-sm transition-colors",
            active ? "bg-surface-2 text-foreground ring-1 ring-brand/40" : "text-muted-foreground hover:bg-surface-2/60 hover:text-foreground",
          )}
        >
          {icon}
          <span className="min-w-0 flex-1 truncate">{label}</span>
          {extra}
        </button>
      </li>
    );
  };

  if (!devices.length) return null;
  return (
    <div className="mb-4">
      <p className="mb-1 flex items-center gap-2 px-2.5 text-[11px] font-medium uppercase tracking-wider text-muted-foreground/70">
        Ver datos de {pending && <Loader2 className="size-3 animate-spin" aria-label="Cambiando" />}
      </p>
      <ul role="radiogroup" aria-label="Ver datos de" className="space-y-0.5">
        {item(null, "Todos", <Layers className="size-4 shrink-0" aria-hidden />)}
        {devices.map((d) =>
          item(
            d.source,
            d.source,
            <DeviceGlyph kind={d.kind} source={d.source} className="size-5 shrink-0 rounded-md" />,
            <span
              className={cn("size-1.5 shrink-0 rounded-full", d.status === "CONNECTED" ? "bg-brand" : d.status === "DISCONNECTED" ? "bg-muted-foreground/50" : "bg-warn")}
              title={d.status === "CONNECTED" ? "Conectado" : d.status === "DISCONNECTED" ? "Desconectado" : "Revisar conexión"}
            />,
          ),
        )}
      </ul>
    </div>
  );
}
