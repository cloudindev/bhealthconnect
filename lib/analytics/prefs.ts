import type { NumericMetricKey } from "@/lib/rook/normalize";

/** Métricas para las que el usuario puede elegir fuente preferida (Ajustes). */
export const PREF_METRICS: Array<{ key: NumericMetricKey; label: string }> = [
  { key: "sleepTotalMin", label: "Sueño (duración y fases)" },
  { key: "sleepEfficiency", label: "Eficiencia del sueño" },
  { key: "hrvRmssd", label: "HRV" },
  { key: "restingHr", label: "FC en reposo" },
  { key: "steps", label: "Pasos" },
  { key: "activeMin", label: "Minutos activos" },
  { key: "kcalTotal", label: "Calorías" },
  { key: "stressAvg", label: "Estrés" },
  { key: "vo2max", label: "VO₂ máx" },
  { key: "weightKg", label: "Peso" },
];
