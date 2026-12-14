/**
 * Catálogo de wearables compatibles (vía ROOK). Fuente única para la landing,
 * /dispositivos, la rejilla de conexión y el panel admin.
 */

export type ConnectMethod = "api" | "app";
export type PillarKey = "sleep" | "physical" | "body";

export type DeviceInfo = {
  /** slug para URLs y claves */
  id: string;
  /** valor exacto de `data_source` en ROOK */
  dataSource: string;
  name: string;
  method: ConnectMethod;
  pillars: PillarKey[];
  /** qué aporta, en lenguaje llano */
  provides: { es: string; en: string };
  /** requiere activar algo con ROOK → detrás de feature flag */
  flag?: "FEATURE_WHOOP" | "FEATURE_DEXCOM";
  /** solo para la UI: tipo de dispositivo */
  kind: "watch" | "ring" | "band" | "phone" | "scale" | "sensor";
};

export const DEVICES: DeviceInfo[] = [
  {
    id: "garmin",
    dataSource: "Garmin",
    name: "Garmin",
    method: "api",
    kind: "watch",
    pillars: ["sleep", "physical", "body"],
    provides: {
      es: "Sueño por fases, HRV, FC en reposo, pasos, intensidad, VO2max, estrés y Body Battery.",
      en: "Sleep stages, HRV, resting HR, steps, intensity, VO2max, stress and Body Battery.",
    },
  },
  {
    id: "oura",
    dataSource: "Oura",
    name: "Oura",
    method: "api",
    kind: "ring",
    pillars: ["sleep", "physical", "body"],
    provides: {
      es: "Sueño muy detallado, HRV nocturna, temperatura de la piel, FC en reposo y actividad.",
      en: "Detailed sleep, nightly HRV, skin temperature, resting HR and activity.",
    },
  },
  {
    id: "fitbit",
    dataSource: "Fitbit",
    name: "Fitbit",
    method: "api",
    kind: "band",
    pillars: ["sleep", "physical", "body"],
    provides: {
      es: "Sueño por fases, pasos, minutos activos, FC en reposo, SpO2 y peso (con báscula Aria). Se conecta con tu cuenta de Google.",
      en: "Sleep stages, steps, active minutes, resting HR, SpO2 and weight (with Aria scale). Connects with your Google account.",
    },
  },
  {
    id: "polar",
    dataSource: "Polar",
    name: "Polar",
    method: "api",
    kind: "watch",
    pillars: ["sleep", "physical"],
    provides: {
      es: "Entrenamientos, FC, recuperación nocturna (Nightly Recharge), sueño y actividad diaria.",
      en: "Workouts, HR, Nightly Recharge, sleep and daily activity.",
    },
  },
  {
    id: "withings",
    dataSource: "Withings",
    name: "Withings",
    method: "api",
    kind: "scale",
    pillars: ["sleep", "physical", "body"],
    provides: {
      es: "Peso, composición corporal, tensión arterial, sueño (Sleep Analyzer) y actividad.",
      en: "Weight, body composition, blood pressure, sleep (Sleep Analyzer) and activity.",
    },
  },
  {
    id: "google-health",
    dataSource: "Google Health",
    name: "Google Health",
    method: "api",
    kind: "watch",
    pillars: ["sleep", "physical", "body"],
    provides: {
      es: "Tu cuenta de Google: Pixel Watch, Fitbit y la app Google Health. Sueño por fases, pasos, FC en reposo, HRV, SpO2 y peso.",
      en: "Your Google account: Pixel Watch, Fitbit and the Google Health app. Sleep stages, steps, resting HR, HRV, SpO2 and weight.",
    },
  },
  {
    id: "whoop",
    dataSource: "Whoop",
    name: "Whoop",
    method: "api",
    kind: "band",
    flag: "FEATURE_WHOOP",
    pillars: ["sleep", "physical"],
    provides: {
      es: "Recuperación, HRV, esfuerzo diario y sueño.",
      en: "Recovery, HRV, daily strain and sleep.",
    },
  },
  {
    id: "dexcom",
    dataSource: "Dexcom",
    name: "Dexcom",
    method: "api",
    kind: "sensor",
    flag: "FEATURE_DEXCOM",
    pillars: ["body"],
    provides: {
      es: "Glucosa continua (CGM).",
      en: "Continuous glucose (CGM).",
    },
  },
  {
    id: "apple-health",
    dataSource: "Apple Health",
    name: "Apple Health",
    method: "app",
    kind: "phone",
    pillars: ["sleep", "physical", "body"],
    provides: {
      es: "Todo lo que registran tu iPhone y tu Apple Watch: sueño, pasos, FC, HRV y más (vía app ROOK).",
      en: "Everything your iPhone and Apple Watch track: sleep, steps, HR, HRV and more (via ROOK app).",
    },
  },
  {
    id: "health-connect",
    dataSource: "Health Connect",
    name: "Health Connect",
    method: "app",
    kind: "phone",
    pillars: ["sleep", "physical", "body"],
    provides: {
      es: "Datos de Android, Samsung Health, Google Fit y otras apps compatibles (vía app ROOK).",
      en: "Data from Android, Samsung Health, Google Fit and other compatible apps (via ROOK app).",
    },
  },
];

/** Orden recomendado de las fuentes: decide el dispositivo por defecto si no hay principal. */
export const SOURCE_PRIORITY = [
  "Oura",
  "Garmin",
  "Whoop",
  "Polar",
  "Google Health",
  "Fitbit",
  "Withings",
  "Apple Health",
  "Health Connect",
  "Dexcom",
] as const;

export const API_SOURCES = DEVICES.filter((d) => d.method === "api").map((d) => d.dataSource);
export const APP_SOURCES = DEVICES.filter((d) => d.method === "app").map((d) => d.dataSource);

/** "Apple Health", "apple_health", "apple-health" → "applehealth". */
const sourceKey = (s: string) => s.toLowerCase().replace(/[\s_-]+/g, "");

export function deviceBySource(dataSource: string): DeviceInfo | undefined {
  const k = sourceKey(dataSource);
  return DEVICES.find((d) => sourceKey(d.dataSource) === k || sourceKey(d.id) === k);
}

/** Formas en que una fuente puede aparecer guardada (nombre de ROOK, id, snake_case). */
export function sourceVariants(dataSource: string): string[] {
  const dev = deviceBySource(dataSource);
  const base = [dataSource, dev?.dataSource, dev?.id].filter((x): x is string => Boolean(x));
  return [...new Set(base.flatMap((s) => [s, s.toLowerCase(), s.toLowerCase().replace(/[\s-]+/g, "_")]))];
}

/** Dispositivos visibles según los feature flags activos. */
export function enabledDevices(flags: { FEATURE_WHOOP?: boolean; FEATURE_DEXCOM?: boolean }): DeviceInfo[] {
  return DEVICES.filter((d) => !d.flag || flags[d.flag]);
}

/**
 * Fitbit y Google Health son, en ROOK, la misma cuenta de Google: al conectar Fitbit la
 * autorización es de Google, ROOK marca las dos como autorizadas y los datos llegan
 * etiquetados "Google Health". Para el usuario es una sola conexión: la que eligió.
 */
const TWINS: Record<string, string> = { Fitbit: "Google Health", "Google Health": "Fitbit" };

export function twinOf(dataSource: string): string | null {
  const dev = deviceBySource(dataSource);
  return dev ? (TWINS[dev.dataSource] ?? null) : null;
}

/**
 * Conexión a la que pertenecen los datos de `source`: la propia si el usuario la tiene;
 * si no, su pareja si esa sí está conectada. `owned` = dataSource de sus conexiones.
 */
export function ownerSource(source: string, owned: Iterable<string>): string {
  const dev = deviceBySource(source);
  if (!dev) return source;
  const twin = TWINS[dev.dataSource];
  const has = new Set(owned);
  return twin && !has.has(dev.dataSource) && has.has(twin) ? twin : source;
}

const KIND_LABEL: Record<DeviceInfo["kind"], string> = { watch: "Reloj", ring: "Anillo", band: "Pulsera", phone: "Móvil", scale: "Báscula", sensor: "Sensor" };

/**
 * Tipo de aparato de una conexión, para mostrarlo ("iPhone", "iPhone y Apple Watch",
 * "Reloj"…). Se deduce del nombre que envía ROOK ("iPhone de Ana", "Apple Watch de Ana");
 * si no hay nombre, del tipo de la fuente (Apple Health vive siempre en un iPhone).
 */
export function hardwareOf(dataSource: string, deviceNames: string[] = []): string {
  const found = new Set<string>();
  const dev = deviceBySource(dataSource);
  for (const n of deviceNames) {
    // El nombre de un iPhone solo describe el aparato en las fuentes de la app (Apple Health);
    // en una fuente por API indica, como mucho, el móvil donde está su app.
    if (dev?.method !== "app" && /iphone|ipad/i.test(n)) continue;
    if (/pixel\s*watch/i.test(n)) found.add("Pixel Watch");
    else if (/galaxy\s*watch/i.test(n)) found.add("Galaxy Watch");
    else if (/fitbit/i.test(n)) found.add("Fitbit");
    else if (/watch/i.test(n)) found.add("Apple Watch");
    else if (/ipad/i.test(n)) found.add("iPad");
    else if (/iphone/i.test(n)) found.add("iPhone");
  }
  if (!found.size) {
    if (dev?.id === "apple-health") found.add("iPhone");
    else if (dev?.id === "health-connect") found.add("Móvil Android");
    else if (dev?.id === "google-health") found.add("Pixel Watch o Fitbit");
    else if (dev) found.add(KIND_LABEL[dev.kind]);
  }
  const list = [...found];
  return list.length > 1 ? `${list.slice(0, -1).join(", ")} y ${list.at(-1)}` : (list[0] ?? "");
}
