/**
 * Normalizador de documentos ROOK → métricas canónicas de biow.
 *
 * - Tolerante: busca cada campo por nombre a cualquier profundidad del objeto de
 *   resumen/evento (las fuentes agrupan distinto: `duration`, `scores`, `heart_rate`…),
 *   ignora `null` y valores no numéricos, y nunca lanza por un campo ausente.
 * - Nunca pierde el raw: el documento completo se guarda aparte (RawPayload).
 * Puro: sin BD ni red.
 */

export type Pillar = "PHYSICAL" | "SLEEP" | "BODY";

export const METRIC_KEYS = [
  "sleepTotalMin",
  "sleepDeepMin",
  "sleepRemMin",
  "sleepLightMin",
  "sleepAwakeMin",
  "sleepLatencyMin",
  "sleepEfficiency",
  "sleepStart",
  "sleepEnd",
  "restingHr",
  "avgHr",
  "hrvRmssd",
  "hrvSdnn",
  "spo2Avg",
  "respRate",
  "skinTempC",
  "steps",
  "distanceM",
  "floors",
  "activeMin",
  "moderateMin",
  "vigorousMin",
  "kcalTotal",
  "kcalActive",
  "vo2max",
  "stressAvg",
  "stressHighMin",
  "weightKg",
  "bmi",
  "heightCm",
  "musclePct",
  "waterPct",
  "bpSys",
  "bpDia",
  "glucoseAvg",
] as const;

export type MetricKey = (typeof METRIC_KEYS)[number];
export type NumericMetricKey = Exclude<MetricKey, "sleepStart" | "sleepEnd">;
export type Metrics = Partial<Record<NumericMetricKey, number>> & { sleepStart?: string; sleepEnd?: string };

export type NormalizedSummary = {
  kind: "summary";
  pillar: Pillar;
  date: string; // YYYY-MM-DD
  datetime: string | null;
  source: string;
  documentVersion: number;
  metrics: Metrics;
  /** Solo rellena huecos: valores rescatados de un resumen combinado de varias fuentes. */
  partial?: true;
};

export type NormalizedEvent = {
  type: string;
  pillar: Pillar;
  datetime: string;
  source: string;
  documentVersion: number;
  data: Record<string, unknown>;
};

type Json = Record<string, unknown>;
const isObj = (v: unknown): v is Json => typeof v === "object" && v !== null && !Array.isArray(v);

const SKIP = (k: string) => k === "non_structured_data_array" || k.endsWith("_granular_data_array");

/** Primer valor no nulo de `key` dentro de `obj` (búsqueda en anchura). */
export function findField(obj: unknown, key: string): unknown {
  const queue: unknown[] = [obj];
  while (queue.length) {
    const cur = queue.shift();
    if (Array.isArray(cur)) {
      queue.push(...cur);
      continue;
    }
    if (!isObj(cur)) continue;
    if (key in cur && cur[key] !== null && cur[key] !== undefined) return cur[key];
    for (const [k, v] of Object.entries(cur)) if (!SKIP(k) && typeof v === "object" && v !== null) queue.push(v);
  }
  return undefined;
}

export function num(v: unknown): number | undefined {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  if (typeof v === "string" && v.trim() !== "" && Number.isFinite(Number(v))) return Number(v);
  return undefined;
}

const round = (v: number, d = 1) => Math.round(v * 10 ** d) / 10 ** d;
const minutes = (s: unknown) => {
  const n = num(s);
  return n === undefined ? undefined : round(n / 60, 1);
};

/** Temperatura de un objeto `temperature_*_object` en sus variantes conocidas. */
export function temperatureC(v: unknown): number | undefined {
  if (!isObj(v)) return num(v);
  const c = num(v.temperature_celsius_float) ?? num(v.temperature_celsius) ?? num(v.celsius);
  if (c !== undefined) return round(c, 2);
  const val = num(v.value);
  if (val !== undefined) return String(v.unit ?? "").toLowerCase().startsWith("f") ? round(((val - 32) * 5) / 9, 2) : round(val, 2);
  return undefined;
}

const KNOWN_SOURCES = ["Garmin", "Oura", "Polar", "Fitbit", "Withings", "Whoop", "Dexcom", "Apple Health", "Health Connect", "Samsung Health", "Android", "Google Health", "Strava"];

/** Fuente canónica: "apple health - third party" → "Apple Health". */
export function canonicalSource(raw: unknown): string {
  if (typeof raw !== "string" || !raw.trim()) return "unknown";
  const l = raw.trim().toLowerCase();
  return KNOWN_SOURCES.find((s) => l === s.toLowerCase() || l.startsWith(`${s.toLowerCase()} `) || l.startsWith(`${s.toLowerCase()}-`)) ?? raw.trim();
}

export function pillarOfStructure(dataStructure: string, doc?: Json): Pillar | null {
  if (dataStructure.startsWith("sleep")) return "SLEEP";
  if (dataStructure === "physical_summary") return "PHYSICAL";
  if (dataStructure === "body_summary") return "BODY";
  if (doc) {
    if (isObj(doc.physical_health)) return "PHYSICAL";
    if (isObj(doc.body_health)) return "BODY";
    if (isObj(doc.sleep_health)) return "SLEEP";
  }
  return null;
}

const PILLAR_KEY: Record<Pillar, string> = { PHYSICAL: "physical_health", SLEEP: "sleep_health", BODY: "body_health" };

function datePart(s: unknown): string | null {
  if (typeof s !== "string") return null;
  const m = s.match(/^(\d{4}-\d{2}-\d{2})/);
  return m ? m[1] : null;
}

/** Convierte "YYYY-MM-DDTHH:MM:SS.ffffff±TZ" (o con espacio) a Date. */
export function parseRookDatetime(s: unknown): Date | null {
  if (typeof s !== "string" || !s) return null;
  const fixed = s.trim().replace(" ", "T").replace(/(\.\d{3})\d+/, "$1");
  const d = new Date(fixed);
  return Number.isNaN(d.getTime()) ? null : d;
}

function setIf<K extends NumericMetricKey>(m: Metrics, k: K, v: number | undefined) {
  if (v !== undefined) m[k] = v;
}

export function extractMetrics(pillar: Pillar, summary: unknown): Metrics {
  const f = (k: string) => findField(summary, k);
  const m: Metrics = {};
  if (pillar === "SLEEP") {
    setIf(m, "sleepTotalMin", minutes(f("sleep_duration_seconds_int")));
    setIf(m, "sleepDeepMin", minutes(f("deep_sleep_duration_seconds_int")));
    setIf(m, "sleepRemMin", minutes(f("rem_sleep_duration_seconds_int")));
    setIf(m, "sleepLightMin", minutes(f("light_sleep_duration_seconds_int")));
    setIf(m, "sleepAwakeMin", minutes(f("time_awake_during_sleep_seconds_int")));
    setIf(m, "sleepLatencyMin", minutes(f("time_to_fall_asleep_seconds_int")));
    setIf(m, "sleepEfficiency", num(f("sleep_efficiency_1_100_score_int")));
    const start = f("sleep_start_datetime_string");
    const end = f("sleep_end_datetime_string");
    if (typeof start === "string") m.sleepStart = start;
    if (typeof end === "string") m.sleepEnd = end;
    setIf(m, "spo2Avg", num(f("saturation_avg_percentage_int")));
    setIf(m, "respRate", num(f("breaths_avg_per_min_int")));
    setIf(m, "skinTempC", temperatureC(f("temperature_avg_object")));
  }
  if (pillar === "PHYSICAL") {
    setIf(m, "steps", num(f("steps_int")));
    setIf(m, "distanceM", num(f("traveled_distance_meters_float")) ?? num(f("walked_distance_meters_float")));
    setIf(m, "floors", num(f("floors_climbed_float")));
    setIf(m, "activeMin", minutes(f("active_seconds_int")));
    setIf(m, "moderateMin", minutes(f("moderate_intensity_seconds_int")));
    setIf(m, "vigorousMin", minutes(f("vigorous_intensity_seconds_int")));
    setIf(m, "kcalTotal", num(f("calories_expenditure_kcal_float")));
    setIf(m, "kcalActive", num(f("calories_net_active_kcal_float")));
    setIf(m, "vo2max", num(f("vo2max_mL_per_min_per_kg_int")));
    setIf(m, "stressAvg", num(f("stress_avg_level_int")));
    setIf(m, "stressHighMin", minutes(f("high_stress_duration_seconds_int")));
    setIf(m, "spo2Avg", num(f("saturation_avg_percentage_int")));
  }
  if (pillar === "BODY") {
    setIf(m, "weightKg", num(f("weight_kg_float")));
    setIf(m, "bmi", num(f("bmi_float")));
    setIf(m, "heightCm", num(f("height_cm_int")) ?? num(f("height_cm_float")));
    setIf(m, "musclePct", num(f("muscle_composition_percentage_int")));
    setIf(m, "waterPct", num(f("water_composition_percentage_int")));
    setIf(m, "skinTempC", temperatureC(f("temperature_avg_object")));
    const bp = f("blood_pressure_avg_object");
    if (isObj(bp)) {
      setIf(m, "bpSys", num(bp.systolic_mmHg_int) ?? num(bp.systolic_mmhg_int));
      setIf(m, "bpDia", num(bp.diastolic_mmHg_int) ?? num(bp.diastolic_mmhg_int));
    }
    setIf(m, "glucoseAvg", num(f("blood_glucose_avg_mg_per_dL_int")));
    setIf(m, "spo2Avg", num(f("saturation_avg_percentage_int")));
  }
  // Comunes a los tres pilares
  setIf(m, "restingHr", num(f("hr_resting_bpm_int")));
  setIf(m, "avgHr", num(f("hr_avg_bpm_int")));
  setIf(m, "hrvRmssd", num(f("hrv_avg_rmssd_float")));
  setIf(m, "hrvSdnn", num(f("hrv_avg_sdnn_float")));
  for (const k of Object.keys(m) as NumericMetricKey[]) {
    const v = m[k];
    if (typeof v === "number") m[k] = round(v, 2);
  }
  return m;
}

export type NormalizeResult =
  | { ok: true; summary: NormalizedSummary | null; events: NormalizedEvent[]; partials?: NormalizedSummary[]; combined?: true }
  | { ok: false; error: string };

/** Normaliza un documento (resumen o evento). Devuelve error legible en vez de lanzar. */
/**
 * Nombres de los aparatos que han generado un documento (p. ej. "iPhone de Ana",
 * "Apple Watch de Ana"). Apple Health los incluye en `non_structured_data_array`
 * (`sources[].name`, `countBySource[].sourceName`); otras fuentes, si los mandan,
 * como `device_name`. Máximo 5, sin repetir.
 */
export function deviceNamesOf(doc: unknown): string[] {
  const out = new Set<string>();
  const add = (v: unknown) => {
    if (typeof v === "string" && v.trim() && v.length <= 60 && !/^com\.|^[0-9A-F-]{30,}$/i.test(v.trim())) out.add(v.trim());
  };
  const walk = (o: unknown, depth: number) => {
    if (depth > 9 || out.size >= 5) return;
    if (Array.isArray(o)) return o.forEach((x) => walk(x, depth + 1));
    if (!isObj(o)) return;
    for (const [k, v] of Object.entries(o)) {
      if (k === "sourceName" || k === "device_name" || k === "device_name_string" || k === "deviceName") add(v);
      else if (k === "sources" && Array.isArray(v)) v.forEach((x) => isObj(x) && add(x.name));
      else if (k === "granularSamples") continue; // miles de muestras, mismos nombres
      else walk(v, depth + 1);
    }
  };
  walk(doc, 0);
  return [...out].slice(0, 5);
}

/** data_structure que se aceptan pero no se normalizan. */
export const IGNORED_STRUCTURES = new Set(["clinical_ready"]);

/**
 * Productos de ROOK que biow no usa (ROOK Scores y ROOK Signals): llegan por el mismo
 * webhook si están activos en el portal. Se responden 200 y no se guardan.
 */
export const DISCARDED_STRUCTURES = new Set(["health_score", "alert_summary", "alert_event"]);

export function normalizeDocument(doc: unknown): NormalizeResult {
  if (!isObj(doc) || typeof doc.data_structure !== "string") return { ok: false, error: "documento sin data_structure" };
  const ds = doc.data_structure;
  // Exportación FHIR de ROOK (clinical_ready): repite datos que ya llegan como resúmenes.
  // Se guarda el raw pero no aporta métricas; no es un error.
  if (IGNORED_STRUCTURES.has(ds) || DISCARDED_STRUCTURES.has(ds)) return { ok: true, summary: null, events: [] };
  const pillar = pillarOfStructure(ds, doc);
  if (!pillar) return { ok: false, error: `data_structure desconocido: ${ds}` };
  const pillarObj = doc[PILLAR_KEY[pillar]];
  if (!isObj(pillarObj)) return { ok: false, error: `falta el objeto ${PILLAR_KEY[pillar]}` };
  const documentVersion = num(doc.document_version) ?? 1;

  if (ds.endsWith("_summary")) {
    const summary = isObj(pillarObj.summary) ? pillarObj.summary[ds] : undefined;
    if (!isObj(summary)) return { ok: false, error: `falta ${PILLAR_KEY[pillar]}.summary.${ds}` };
    const meta = isObj(summary.metadata) ? summary.metadata : {};
    const sources = Array.isArray(meta.sources_of_data_array) ? meta.sources_of_data_array : [];
    const datetime = typeof meta.datetime_string === "string" ? meta.datetime_string : null;
    const date = (pillar === "SLEEP" ? datePart(findField(summary, "sleep_date_string")) : null) ?? datePart(datetime);
    if (!date) return { ok: false, error: "no se puede determinar la fecha del resumen" };
    // Resumen combinado: ROOK mezcla (y a veces suma) varias fuentes en los mismos campos y no
    // dice de cuál es cada valor. No se atribuye a ningún dispositivo; solo se rescata lo que
    // viene identificado por fuente en non_structured_data, y solo para rellenar huecos.
    const distinct = [...new Set(sources.map(canonicalSource))];
    if (distinct.length > 1) {
      const partials = partialsFromCombined(summary).map(({ source, metrics }) => ({ kind: "summary" as const, pillar, date, datetime, source, documentVersion: 0, metrics, partial: true as const }));
      return { ok: true, summary: null, events: [], partials, combined: true };
    }
    return {
      ok: true,
      summary: { kind: "summary", pillar, date, datetime, source: canonicalSource(sources[0]), documentVersion, metrics: extractMetrics(pillar, summary) },
      events: [],
    };
  }

  // Eventos: <pilar>.events.<tipo>_event (array)
  const eventsObj = isObj(pillarObj.events) ? pillarObj.events : {};
  const list = eventsObj[ds];
  if (!Array.isArray(list)) return { ok: false, error: `falta ${PILLAR_KEY[pillar]}.events.${ds}` };
  const type = ds.replace(/_event$/, "");
  const events: NormalizedEvent[] = [];
  for (const ev of list) {
    if (!isObj(ev)) continue;
    const meta = isObj(ev.metadata) ? ev.metadata : {};
    const datetime = typeof meta.datetime_string === "string" ? meta.datetime_string : null;
    if (!datetime || !parseRookDatetime(datetime)) continue;
    const sources = Array.isArray(meta.sources_of_data_array) ? meta.sources_of_data_array : [];
    // Guardamos el evento sin granulares ni no estructurados (están en el raw)
    const data: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(ev)) {
      if (k === "non_structured_data_array" || k === "metadata") continue;
      data[k] = isObj(v) ? Object.fromEntries(Object.entries(v).filter(([kk]) => !kk.endsWith("_granular_data_array"))) : v;
    }
    data.metrics = extractMetrics(pillar, ev);
    data.underActivity = meta.was_the_user_under_physical_activity_bool ?? null;
    events.push({ type, pillar, datetime, source: canonicalSource(sources[0]), documentVersion, data });
  }
  return { ok: true, summary: null, events };
}

/**
 * Valores atribuibles a una fuente dentro de un resumen combinado. Google Health manda sus
 * datos en el formato de su API: `hrv.dataPoints[].dailyHeartRateVariability`,
 * `height.dataPoints[].height.heightMillimeters`, `weight.dataPoints[].weight.weightGrams`.
 */
export function partialsFromCombined(summary: Json): Array<{ source: string; metrics: Metrics }> {
  const blocks = [summary.non_structured_data, summary.non_structured_data_array].find(Array.isArray) as unknown[] | undefined;
  const bySource = new Map<string, Metrics>();
  const points = (o: unknown, key: string): Json[] => {
    const v = isObj(o) ? o[key] : undefined;
    return isObj(v) && Array.isArray(v.dataPoints) ? v.dataPoints.filter(isObj) : [];
  };
  const last = <T,>(arr: T[]) => arr[arr.length - 1];
  for (const b of blocks ?? []) {
    if (!isObj(b) || typeof b.source_of_data_string !== "string") continue;
    const source = canonicalSource(b.source_of_data_string);
    const m = bySource.get(source) ?? {};
    const hrv = last(points(b, "hrv").map((p) => num(isObj(p.dailyHeartRateVariability) ? p.dailyHeartRateVariability.averageHeartRateVariabilityMilliseconds : undefined)).filter((x): x is number => x !== undefined));
    if (hrv !== undefined) m.hrvRmssd = round(hrv, 2);
    const mm = last(points(b, "height").map((p) => num(isObj(p.height) ? p.height.heightMillimeters : undefined)).filter((x): x is number => x !== undefined));
    if (mm !== undefined && mm > 500) m.heightCm = Math.round(mm / 10);
    const g = last(points(b, "weight").map((p) => num(isObj(p.weight) ? p.weight.weightGrams : undefined)).filter((x): x is number => x !== undefined));
    if (g !== undefined && g > 1000) m.weightKg = round(g / 1000, 2);
    bySource.set(source, m);
  }
  return [...bySource].filter(([, m]) => Object.keys(m).length).map(([source, metrics]) => ({ source, metrics }));
}

/** Idempotencia (sección 4.4): solo se sobrescribe si la versión entrante es ≥ la guardada. */
export function shouldOverwrite(incoming: number, stored: number | null | undefined): boolean {
  return stored === null || stored === undefined || incoming >= stored;
}
