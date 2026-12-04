export const ROOK_BASE_URLS = {
  sandbox: "https://api.rook-connect.review",
  production: "https://api.rook-connect.com",
} as const;

export type RookEnv = keyof typeof ROOK_BASE_URLS;

export type RookConfig = {
  env: RookEnv;
  baseUrl: string;
  clientUuid: string;
  secretKey: string;
  signingKey: string | undefined;
  mock: boolean;
};

/** Configuración de ROOK desde el entorno. Cambiar a producción = cambiar variables, no código. */
export function rookConfig(): RookConfig {
  const env: RookEnv = process.env.ROOK_ENV === "production" ? "production" : "sandbox";
  return {
    env,
    baseUrl: ROOK_BASE_URLS[env],
    clientUuid: process.env.ROOK_CLIENT_UUID ?? "",
    secretKey: process.env.ROOK_SECRET_KEY ?? "",
    signingKey: process.env.ROOK_WEBHOOK_SIGNING_KEY || undefined,
    mock: process.env.ROOK_MOCK === "true" || process.env.ROOK_MOCK === "1",
  };
}

/** Fuentes que se autorizan por API (OAuth en el navegador) vía /authorizer. */
export const AUTHORIZER_SOURCES = ["Garmin", "Oura", "Polar", "Fitbit", "Withings", "Google Health", "Whoop", "Dexcom"] as const;
export type AuthorizerSource = (typeof AUTHORIZER_SOURCES)[number];

export function isAuthorizerSource(s: string): s is AuthorizerSource {
  return (AUTHORIZER_SOURCES as readonly string[]).includes(s);
}

export const PILLAR_PATH = {
  physical: "physical_health",
  sleep: "sleep_health",
  body: "body_health",
} as const;
export type PillarKey = keyof typeof PILLAR_PATH;

/** Tipos de evento disponibles por API (sección 4.3). `steps` solo llega por webhook. */
export const EVENT_TYPES = {
  physical: ["activity", "heart_rate", "oxygenation", "stress"],
  sleep: [],
  body: ["body_metrics", "heart_rate", "oxygenation", "nutrition", "mood", "hydration", "blood_glucose", "blood_pressure", "temperature"],
} as const satisfies Record<PillarKey, readonly string[]>;
