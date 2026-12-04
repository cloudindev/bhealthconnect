import type { FormatKind } from "@/lib/charts/format";
import type { NumericMetricKey } from "@/lib/rook/normalize";

export type MetricMeta = { label: string; kind: FormatKind; better: "up" | "down" | null; group: "Sueño" | "Corazón" | "Actividad" | "Cuerpo" };

/** Metadatos de presentación de cada métrica normalizada. */
export const METRICS: Partial<Record<NumericMetricKey, MetricMeta>> = {
  sleepTotalMin: { label: "Duración del sueño", kind: "hm", better: "up", group: "Sueño" },
  sleepDeepMin: { label: "Sueño profundo", kind: "minutes", better: "up", group: "Sueño" },
  sleepRemMin: { label: "Sueño REM", kind: "minutes", better: "up", group: "Sueño" },
  sleepLightMin: { label: "Sueño ligero", kind: "minutes", better: null, group: "Sueño" },
  sleepAwakeMin: { label: "Despierto", kind: "minutes", better: "down", group: "Sueño" },
  sleepLatencyMin: { label: "Tiempo en dormirte", kind: "minutes", better: "down", group: "Sueño" },
  sleepEfficiency: { label: "Eficiencia del sueño", kind: "pct", better: "up", group: "Sueño" },
  spo2Avg: { label: "SpO₂ media", kind: "pct", better: null, group: "Sueño" },
  respRate: { label: "Respiración", kind: "dec1", better: null, group: "Sueño" },
  restingHr: { label: "FC en reposo", kind: "bpm", better: "down", group: "Corazón" },
  avgHr: { label: "FC media", kind: "bpm", better: null, group: "Corazón" },
  hrvRmssd: { label: "Variabilidad cardiaca (HRV)", kind: "ms", better: "up", group: "Corazón" },
  hrvSdnn: { label: "Variabilidad cardiaca (SDNN)", kind: "ms", better: "up", group: "Corazón" },
  steps: { label: "Pasos", kind: "steps", better: "up", group: "Actividad" },
  distanceM: { label: "Distancia", kind: "km", better: "up", group: "Actividad" },
  floors: { label: "Pisos", kind: "int", better: "up", group: "Actividad" },
  activeMin: { label: "Minutos activos", kind: "minutes", better: "up", group: "Actividad" },
  moderateMin: { label: "Intensidad moderada", kind: "minutes", better: "up", group: "Actividad" },
  vigorousMin: { label: "Intensidad vigorosa", kind: "minutes", better: "up", group: "Actividad" },
  kcalTotal: { label: "Calorías totales", kind: "kcal", better: null, group: "Actividad" },
  kcalActive: { label: "Calorías activas", kind: "kcal", better: "up", group: "Actividad" },
  vo2max: { label: "VO₂ máx", kind: "dec1", better: "up", group: "Actividad" },
  stressAvg: { label: "Estrés medio", kind: "int", better: "down", group: "Actividad" },
  stressHighMin: { label: "Estrés alto", kind: "minutes", better: "down", group: "Actividad" },
  weightKg: { label: "Peso", kind: "kg", better: null, group: "Cuerpo" },
  bmi: { label: "IMC", kind: "dec1", better: null, group: "Cuerpo" },
  heightCm: { label: "Altura", kind: "cm", better: null, group: "Cuerpo" },
  musclePct: { label: "Masa muscular", kind: "pct", better: null, group: "Cuerpo" },
  waterPct: { label: "Agua corporal", kind: "pct", better: null, group: "Cuerpo" },
  skinTempC: { label: "Temperatura", kind: "temp", better: null, group: "Cuerpo" },
  bpSys: { label: "Tensión sistólica", kind: "mmhg", better: null, group: "Cuerpo" },
  bpDia: { label: "Tensión diastólica", kind: "mmhg", better: null, group: "Cuerpo" },
  glucoseAvg: { label: "Glucosa media", kind: "mgdl", better: null, group: "Cuerpo" },
};

export function goodness(better: MetricMeta["better"], delta: number | null): boolean | null {
  if (!better || delta === null || Math.abs(delta) < 1e-9) return null;
  return better === "up" ? delta > 0 : delta < 0;
}
