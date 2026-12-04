import Link from "next/link";
import { ArrowDownRight, ArrowRight, ArrowUpRight, Info } from "lucide-react";
import { Sparkline } from "@/components/charts/sparkline";
import { HeartLine, SleepArc, StepRings } from "@/components/visuals/micro";
import { DISCLAIMER } from "@/lib/analytics/trends";
import { cn } from "@/lib/utils";

export function ChartCard({ title, subtitle, children, className, action }: { title: string; subtitle?: string; children: React.ReactNode; className?: string; action?: React.ReactNode }) {
  return (
    <section className={cn("rounded-3xl border bg-card p-5 sm:p-6", className)} aria-label={title}>
      <div className="mb-4 flex items-start justify-between gap-4">
        <div>
          <h2 className="font-medium">{title}</h2>
          {subtitle && <p className="mt-0.5 text-sm text-muted-foreground">{subtitle}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

export type KpiProps = { label: string; value: string; delta?: string | null; good?: boolean | null; spark?: number[]; hint?: string; href?: string };

export function KpiCard({ label, value, delta, good, spark, hint, href }: KpiProps) {
  // La flecha indica el sentido del cambio; el color, si es favorable
  const Arrow = delta?.startsWith("+") ? ArrowUpRight : delta?.startsWith("−") ? ArrowDownRight : ArrowRight;
  const body = (
    <>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-1 font-mono text-2xl font-semibold tabular-nums tracking-tight">{value}</p>
      <div className="mt-1 flex min-h-5 items-center gap-1 text-xs">
        {delta ? (
          <span className={cn("inline-flex items-center gap-0.5", good === true ? "text-brand" : good === false ? "text-warn" : "text-muted-foreground")}>
            <Arrow className="size-3.5" aria-hidden />
            {delta}
            <span className="sr-only">{good === true ? " (mejor que el periodo anterior)" : good === false ? " (peor que el periodo anterior)" : ""}</span>
          </span>
        ) : (
          <span className="text-muted-foreground">{hint ?? ""}</span>
        )}
      </div>
      {spark && spark.length > 1 && <Sparkline values={spark} className="mt-3 h-8 w-full" />}
    </>
  );
  const cls = "block rounded-2xl border bg-card p-4 transition-colors";
  return href ? (
    <Link href={href} className={cn(cls, "hover:border-brand/40")}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}

export function EmptyState({ kind = "sleep", title, children }: { kind?: "sleep" | "heart" | "activity"; title: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-4 rounded-3xl border border-dashed p-10 text-center">
      {kind === "sleep" ? <SleepArc className="w-24" /> : kind === "heart" ? <HeartLine className="w-32" /> : <StepRings className="w-24" />}
      <p className="font-medium">{title}</p>
      {children && <div className="max-w-md text-sm text-muted-foreground">{children}</div>}
    </div>
  );
}

export function Disclaimer() {
  return (
    <p className="mt-12 flex items-center gap-2 border-t pt-6 text-xs text-muted-foreground">
      <Info className="size-3.5 shrink-0" aria-hidden />
      {DISCLAIMER}
    </p>
  );
}

export function NoDataYet() {
  return (
    <EmptyState kind="sleep" title="Tus primeros datos llegarán pronto">
      <p>
        En cuanto conectes un wearable, verás aquí tu sueño, actividad y corazón. Los primeros datos suelen llegar tras la primera noche.{" "}
        <Link href="/app/dispositivos" className="text-brand hover:underline">
          Conectar un dispositivo
        </Link>
      </p>
    </EmptyState>
  );
}
