/**
 * Generador determinista de documentos ROOK para el modo mock, el seed y los tests.
 * Parte de documentos reales del dataset público de ROOK (fixtures/rook) y solo
 * sustituye fechas, ids y valores. Puro: sin red ni BD.
 */
import sleepSummary from "@/fixtures/rook/sleep_summary.json";
import physicalSummary from "@/fixtures/rook/physical_summary.json";
import bodySummary from "@/fixtures/rook/body_summary.json";
import physicalHeartRate from "@/fixtures/rook/physical.heart_rate_event.json";
import physicalActivity from "@/fixtures/rook/physical.activity_event.json";
import physicalSteps from "@/fixtures/rook/physical.steps_event.json";
import bodyMetrics from "@/fixtures/rook/body.body_metrics_event.json";
import bodyBloodPressure from "@/fixtures/rook/body.blood_pressure_event.json";

type Json = Record<string, unknown>;

export const TEMPLATES = {
  sleep_summary: sleepSummary,
  physical_summary: physicalSummary,
  body_summary: bodySummary,
  "physical.heart_rate_event": physicalHeartRate,
  "physical.activity_event": physicalActivity,
  "physical.steps_event": physicalSteps,
  "body.body_metrics_event": bodyMetrics,
  "body.blood_pressure_event": bodyBloodPressure,
} as const;

export type TemplateName = keyof typeof TEMPLATES;

/** PRNG determinista (mulberry32) a partir de una cadena. */
export function seededRandom(seed: string): () => number {
  let h = 1779033703 ^ seed.length;
  for (let i = 0; i < seed.length; i++) {
    h = Math.imul(h ^ seed.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  let a = h >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function clone<T>(v: T): T {
  return JSON.parse(JSON.stringify(v)) as T;
}

/** Asigna `value` a todas las claves `key` del documento (salvo datos no estructurados). */
export function setDeep(obj: unknown, key: string, value: unknown): void {
  if (Array.isArray(obj)) return obj.forEach((o) => setDeep(o, key, value));
  if (!obj || typeof obj !== "object") return;
  for (const [k, v] of Object.entries(obj as Json)) {
    if (k === "non_structured_data_array") continue;
    if (k === key) (obj as Json)[k] = value;
    else if (v && typeof v === "object") setDeep(v, key, value);
  }
}

/** Vacía los arrays granulares (los documentos de mock deben ser ligeros). */
function clearGranular(obj: unknown): void {
  if (Array.isArray(obj)) return obj.forEach(clearGranular);
  if (!obj || typeof obj !== "object") return;
  for (const [k, v] of Object.entries(obj as Json)) {
    if (k.endsWith("_granular_data_array")) (obj as Json)[k] = [];
    else if (k === "non_structured_data_array") (obj as Json)[k] = [];
    else if (v && typeof v === "object") clearGranular(v);
  }
}

function personalize(doc: Json, ids: { userId: string; clientUuid: string }): Json {
  const s = JSON.stringify(doc).replaceAll("{{user_id}}", ids.userId).replaceAll("{{client_uuid}}", ids.clientUuid);
  return JSON.parse(s) as Json;
}

const pad = (n: number) => String(n).padStart(2, "0");
const iso = (date: string, h: number, m: number, offset = "+01:00") => `${date}T${pad(h)}:${pad(m)}:00.000000${offset}`;
function addDays(date: string, days: number): string {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Perfil fisiológico de base por fuente: cada wearable mide ligeramente distinto. */
const SOURCE_BIAS: Record<string, { hrv: number; rhr: number; sleep: number; steps: number }> = {
  Oura: { hrv: 4, rhr: -1, sleep: 8, steps: -800 },
  Garmin: { hrv: 0, rhr: 0, sleep: 0, steps: 0 },
  Whoop: { hrv: 6, rhr: -1, sleep: 4, steps: 0 },
  Polar: { hrv: -2, rhr: 1, sleep: -4, steps: 300 },
  Fitbit: { hrv: -3, rhr: 1, sleep: -6, steps: 500 },
  Withings: { hrv: -5, rhr: 2, sleep: -10, steps: -400 },
  "Google Health": { hrv: -2, rhr: 1, sleep: -5, steps: 450 },
  "Apple Health": { hrv: -1, rhr: 0, sleep: -12, steps: 700 },
  "Health Connect": { hrv: -2, rhr: 1, sleep: -8, steps: 400 },
};

type DayOpts = { userId: string; clientUuid: string; source: string; date: string; dayIndex?: number; documentVersion?: number; offset?: string };

/** Curva suave + ruido: valores verosímiles que evolucionan durante 90 días. */
function vitals(o: DayOpts) {
  const rnd = seededRandom(`${o.userId}|${o.source}|${o.date}`);
  const i = o.dayIndex ?? 0;
  const b = SOURCE_BIAS[o.source] ?? SOURCE_BIAS.Garmin;
  const noise = (amp: number) => (rnd() - 0.5) * 2 * amp;
  const wave = Math.sin(i / 9);
  const hrv = Math.max(18, Math.round(52 + b.hrv + 7 * wave + i * 0.06 + noise(7)));
  const rhr = Math.max(40, Math.round(56 + b.rhr - 2 * wave - i * 0.015 + noise(2.5)));
  const sleepMin = Math.round(430 + b.sleep + 25 * Math.sin(i / 5) + noise(35));
  const deep = Math.round(sleepMin * (0.16 + noise(0.04)));
  const rem = Math.round(sleepMin * (0.22 + noise(0.04)));
  const awake = Math.round(18 + noise(12));
  const latency = Math.max(2, Math.round(14 + noise(9)));
  const efficiency = Math.min(98, Math.max(70, Math.round((sleepMin / (sleepMin + awake + latency)) * 100)));
  const weekend = [0, 6].includes(new Date(`${o.date}T12:00:00Z`).getUTCDay());
  const steps = Math.max(1500, Math.round(8800 + b.steps + (weekend ? 2200 : 0) + 2500 * Math.sin(i / 4) + noise(2200)));
  return { rnd, hrv, rhr, sleepMin, deep, rem, awake, latency, efficiency, steps, noise, wave, i };
}

export function mockSleepSummary(o: DayOpts): Json {
  const v = vitals(o);
  const doc = personalize(clone(TEMPLATES.sleep_summary) as Json, o);
  clearGranular(doc);
  const offset = o.offset ?? "+01:00";
  const prev = addDays(o.date, -1);
  const startMin = 23 * 60 + Math.round(v.noise(50));
  const start = iso(startMin >= 24 * 60 ? o.date : prev, Math.floor((startMin % 1440) / 60), startMin % 60, offset);
  const endTotal = startMin + v.sleepMin + v.awake + v.latency - 1440;
  const end = iso(o.date, Math.floor(endTotal / 60), Math.max(0, endTotal % 60), offset);
  const set = (k: string, val: unknown) => setDeep(doc, k, val);
  set("sleep_start_datetime_string", start);
  set("sleep_end_datetime_string", end);
  set("sleep_date_string", `${o.date}T00:00:00.000000Z`);
  set("sleep_duration_seconds_int", v.sleepMin * 60);
  set("time_in_bed_seconds_int", (v.sleepMin + v.awake + v.latency) * 60);
  set("deep_sleep_duration_seconds_int", v.deep * 60);
  set("rem_sleep_duration_seconds_int", v.rem * 60);
  set("light_sleep_duration_seconds_int", (v.sleepMin - v.deep - v.rem) * 60);
  set("time_to_fall_asleep_seconds_int", v.latency * 60);
  set("time_awake_during_sleep_seconds_int", v.awake * 60);
  set("sleep_efficiency_1_100_score_int", v.efficiency);
  set("sleep_quality_rating_1_5_score_int", Math.min(5, Math.max(1, Math.round(v.efficiency / 20))));
  set("hr_resting_bpm_int", v.rhr);
  set("hr_avg_bpm_int", v.rhr + 5);
  set("hr_minimum_bpm_int", v.rhr - 3);
  set("hr_maximum_bpm_int", v.rhr + 18);
  set("hrv_avg_rmssd_float", v.hrv + 0.4);
  set("hrv_avg_sdnn_float", Math.round(v.hrv * 1.15 * 10) / 10);
  set("saturation_avg_percentage_int", 95 + Math.round(v.rnd() * 3));
  set("breaths_avg_per_min_int", 14 + Math.round(v.rnd() * 3));
  set("temperature_avg_object", { temperature_celsius_float: Math.round((36.3 + v.noise(0.3)) * 100) / 100, measurement_type_string: "skin" });
  set("datetime_string", end);
  set("sources_of_data_array", [o.source]);
  doc.document_version = o.documentVersion ?? 1;
  return doc;
}

export function mockPhysicalSummary(o: DayOpts): Json {
  const v = vitals(o);
  const doc = personalize(clone(TEMPLATES.physical_summary) as Json, o);
  clearGranular(doc);
  const set = (k: string, val: unknown) => setDeep(doc, k, val);
  const activeMin = Math.round(v.steps / 110 + v.noise(10));
  const moderate = Math.max(0, Math.round(activeMin * 0.35 + v.noise(8)));
  const vigorous = Math.max(0, Math.round(activeMin * 0.12 + v.noise(6)));
  set("steps_int", v.steps);
  set("active_steps_int", Math.round(v.steps * 0.62));
  set("traveled_distance_meters_float", Math.round(v.steps * 0.74));
  set("walked_distance_meters_float", Math.round(v.steps * 0.7));
  set("floors_climbed_float", Math.max(0, Math.round(8 + v.noise(6))));
  set("active_seconds_int", activeMin * 60);
  set("low_intensity_seconds_int", Math.max(0, activeMin - moderate - vigorous) * 60);
  set("moderate_intensity_seconds_int", moderate * 60);
  set("vigorous_intensity_seconds_int", vigorous * 60);
  set("calories_expenditure_kcal_float", Math.round(2050 + v.steps * 0.045 + v.noise(120)));
  set("calories_net_active_kcal_float", Math.round(v.steps * 0.045 + vigorous * 6 + v.noise(60)));
  set("hr_resting_bpm_int", v.rhr);
  set("hr_avg_bpm_int", v.rhr + 14);
  set("hrv_avg_rmssd_float", v.hrv);
  set("hrv_avg_sdnn_float", Math.round(v.hrv * 1.1));
  set("vo2max_mL_per_min_per_kg_int", Math.round(44 + v.i * 0.02 + v.noise(1.2)));
  set("stress_avg_level_int", Math.max(5, Math.round(32 - 6 * v.wave + v.noise(8))));
  set("stress_maximum_level_int", Math.round(78 + v.noise(12)));
  set("high_stress_duration_seconds_int", Math.max(0, Math.round((40 - 10 * v.wave + v.noise(20)) * 60)));
  set("saturation_avg_percentage_int", 96 + Math.round(v.rnd() * 2));
  // FC intradía (cada 15 min) para la vista Corazón
  const hr: { hr_bpm_int: number; datetime_string: string }[] = [];
  for (let q = 0; q < 96; q++) {
    const h = q / 4;
    const day = h >= 7 && h <= 23 ? 1 : 0;
    const activity = h > 18 && h < 19.5 ? 45 : h > 8 && h < 9 ? 25 : 0;
    hr.push({ hr_bpm_int: Math.round(v.rhr + day * 14 + activity + v.noise(5)), datetime_string: iso(o.date, Math.floor(h), (q % 4) * 15, o.offset) });
  }
  // datetime_string primero: setDeep cambia todas las claves con ese nombre (también las granulares)
  set("datetime_string", iso(o.date, 23, 59, o.offset));
  set("hr_granular_data_array", hr);
  set("sources_of_data_array", [o.source]);
  doc.document_version = o.documentVersion ?? 1;
  return doc;
}

export function mockBodySummary(o: DayOpts): Json {
  const v = vitals(o);
  const doc = personalize(clone(TEMPLATES.body_summary) as Json, o);
  clearGranular(doc);
  const set = (k: string, val: unknown) => setDeep(doc, k, val);
  const weight = Math.round((76.5 - v.i * 0.012 + v.noise(0.4)) * 10) / 10;
  set("weight_kg_float", weight);
  set("height_cm_int", 176);
  set("bmi_float", Math.round((weight / 1.76 ** 2) * 10) / 10);
  set("muscle_composition_percentage_int", Math.round(41 + v.noise(1)));
  set("water_composition_percentage_int", Math.round(56 + v.noise(1.5)));
  set("blood_pressure_avg_object", { systolic_mmHg_int: Math.round(118 + v.noise(6)), diastolic_mmHg_int: Math.round(76 + v.noise(4)) });
  set("temperature_avg_object", { temperature_celsius_float: Math.round((36.5 + v.noise(0.2)) * 100) / 100, measurement_type_string: "body" });
  set("hr_resting_bpm_int", v.rhr);
  set("saturation_avg_percentage_int", 97);
  set("datetime_string", iso(o.date, 8, 5, o.offset));
  set("sources_of_data_array", [o.source]);
  doc.document_version = o.documentVersion ?? 1;
  return doc;
}

/** Qué pilares aporta cada fuente en el mock. */
export const MOCK_PILLARS: Record<string, Array<"sleep" | "physical" | "body">> = {
  Oura: ["sleep", "physical"],
  Garmin: ["sleep", "physical"],
  Whoop: ["sleep", "physical"],
  Polar: ["sleep", "physical"],
  Fitbit: ["sleep", "physical"],
  Withings: ["body", "sleep"],
  "Google Health": ["sleep", "physical", "body"],
  "Apple Health": ["sleep", "physical", "body"],
  "Health Connect": ["sleep", "physical"],
  Dexcom: ["body"],
};

/** Genera `days` días de documentos para una fuente, terminando en `endDate` (incluida). */
export function generateMockHistory(o: { userId: string; clientUuid: string; source: string; endDate: string; days: number; offset?: string }): Json[] {
  const docs: Json[] = [];
  const pillars = MOCK_PILLARS[o.source] ?? ["sleep", "physical"];
  for (let k = o.days - 1; k >= 0; k--) {
    const date = addDays(o.endDate, -k);
    const base = { ...o, date, dayIndex: o.days - 1 - k };
    if (pillars.includes("sleep")) docs.push(mockSleepSummary(base));
    if (pillars.includes("physical")) docs.push(mockPhysicalSummary(base));
    // Báscula: no todos los días
    if (pillars.includes("body") && seededRandom(`${o.userId}|${date}|w`)() < 0.6) docs.push(mockBodySummary(base));
  }
  return docs;
}

export function mockEvent(name: Exclude<TemplateName, "sleep_summary" | "physical_summary" | "body_summary">, o: DayOpts): Json {
  const doc = personalize(clone(TEMPLATES[name]) as Json, o);
  setDeep(doc, "datetime_string", iso(o.date, 12, 0, o.offset));
  setDeep(doc, "sources_of_data_array", [o.source]);
  doc.document_version = o.documentVersion ?? 1;
  return doc;
}

export function mockNotification(o: { userId: string; clientUuid: string; action: string; dataSource?: string; level?: string; at?: Date }): Json {
  return {
    client_uuid: o.clientUuid,
    user_id: o.userId,
    action: o.action,
    action_datetime: rookDatetime(o.at ?? new Date()),
    data_source: o.dataSource ?? null,
    level: o.level ?? "info",
    message: null,
  };
}

/** Fecha en el formato de ROOK: YYYY-MM-DDTHH:MM:SS.ffffffZ */
export function rookDatetime(d: Date): string {
  return d.toISOString().replace(/\.(\d{3})Z$/, ".$1000Z");
}
