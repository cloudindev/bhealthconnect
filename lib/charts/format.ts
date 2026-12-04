/** Formatos de valores por clave (las funciones no pueden cruzar servidor → cliente). */
export type FormatKind = "int" | "dec1" | "minutes" | "hm" | "clock" | "pct" | "bpm" | "ms" | "kg" | "steps" | "kcal" | "temp" | "mmhg" | "mgdl" | "score" | "km" | "cm";

const nf0 = new Intl.NumberFormat("es-ES", { maximumFractionDigits: 0 });
const nf1 = new Intl.NumberFormat("es-ES", { maximumFractionDigits: 1, minimumFractionDigits: 1 });

export function fmt(kind: FormatKind, v: number | null | undefined): string {
  if (v === null || v === undefined || !Number.isFinite(v)) return "—";
  switch (kind) {
    case "int":
      return nf0.format(v);
    case "dec1":
      return nf1.format(v);
    case "minutes":
      return `${nf0.format(v)} min`;
    case "hm": {
      const m = Math.round(v);
      return `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, "0")}`;
    }
    case "clock": {
      // horas decimales desde medianoche (pueden pasar de 24 o ser negativas)
      const h = ((v % 24) + 24) % 24;
      const mm = Math.round((h % 1) * 60);
      return `${String(Math.floor(h) + (mm === 60 ? 1 : 0)).padStart(2, "0")}:${String(mm % 60).padStart(2, "0")}`;
    }
    case "pct":
      return `${nf0.format(v)} %`;
    case "bpm":
      return `${nf0.format(v)} lpm`;
    case "ms":
      return `${nf0.format(v)} ms`;
    case "kg":
      return `${nf1.format(v)} kg`;
    case "steps":
      return nf0.format(v);
    case "kcal":
      return `${nf0.format(v)} kcal`;
    case "temp":
      return `${nf1.format(v)} °C`;
    case "mmhg":
      return `${nf0.format(v)} mmHg`;
    case "mgdl":
      return `${nf0.format(v)} mg/dL`;
    case "score":
      return nf0.format(v);
    case "cm":
      return `${nf0.format(v)} cm`;
    case "km":
      return `${nf1.format(v / 1000)} km`;
  }
}

/** Formato de diferencia con signo (−, +). */
export function fmtDelta(kind: FormatKind, d: number | null | undefined): string {
  if (d === null || d === undefined || !Number.isFinite(d)) return "";
  // Diferencias de duración/hora en minutos; el resto en su unidad
  const k: FormatKind = kind === "clock" || kind === "hm" ? "minutes" : kind;
  const abs = kind === "clock" ? Math.abs(d) * 60 : Math.abs(d);
  const text = fmt(k, abs);
  if (/^0([,.]0)?( |$)/.test(text)) return `±${text}`;
  return `${d > 0 ? "+" : "−"}${text}`;
}

const dShort = new Intl.DateTimeFormat("es-ES", { day: "numeric", month: "short", timeZone: "UTC" });
const dLong = new Intl.DateTimeFormat("es-ES", { weekday: "short", day: "numeric", month: "long", timeZone: "UTC" });
export const fmtDay = (d: string) => dShort.format(new Date(`${d}T00:00:00Z`));
export const fmtDayLong = (d: string) => dLong.format(new Date(`${d}T00:00:00Z`));
