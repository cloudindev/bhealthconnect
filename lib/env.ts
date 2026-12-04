import "server-only";
import { z } from "zod";

/**
 * Variables de entorno del servidor, validadas de forma perezosa para que
 * `next build` no falle si faltan (p. ej. en una preview sin configurar).
 */
const boolish = z
  .string()
  .optional()
  .transform((v) => v === "true" || v === "1");

const schema = z.object({
  NEXT_PUBLIC_APP_URL: z.string().url().default("http://localhost:3000"),
  NEXT_PUBLIC_SUPABASE_URL: z.string().url(),
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z.string().min(1),
  SUPABASE_SECRET_KEY: z.string().min(1),
  DATABASE_URL: z.string().min(1),
  APP_ENCRYPTION_KEY: z.string().optional(),
  INVITE_TOKEN_TTL_DAYS: z.coerce.number().int().positive().default(30),
  RESEND_API_KEY: z.string().optional(),
  EMAIL_FROM: z.string().default("biow <hola@biow.es>"),
  ROOK_ENV: z.enum(["sandbox", "production"]).default("sandbox"),
  ROOK_CLIENT_UUID: z.string().default(""),
  ROOK_SECRET_KEY: z.string().default(""),
  ROOK_WEBHOOK_SIGNING_KEY: z.string().optional(),
  ROOK_MOCK: boolish,
  CRON_SECRET: z.string().optional(),
  INVITES_API_KEY: z.string().optional(),
  ADMIN_EMAILS: z.string().default(""),
  BIOW_SERIAL_REGEX: z.string().default("^[A-Z0-9]{6,20}$"),
  FEATURE_WHOOP: boolish,
  FEATURE_DEXCOM: boolish,
  UPSTASH_REDIS_REST_URL: z.string().optional(),
  UPSTASH_REDIS_REST_TOKEN: z.string().optional(),
});

export type Env = z.infer<typeof schema>;

let cached: Env | null = null;

export function env(): Env {
  if (cached) return cached;
  const parsed = schema.safeParse(process.env);
  if (!parsed.success) {
    const keys = parsed.error.issues.map((i) => i.path.join(".")).join(", ");
    // Nunca imprimimos valores, solo los nombres de las variables con problemas
    throw new Error(`Variables de entorno inválidas o ausentes: ${keys}`);
  }
  cached = parsed.data;
  return cached;
}

export function appUrl(path = ""): string {
  const base = (process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000").replace(/\/$/, "");
  return `${base}${path}`;
}

export function adminEmails(): string[] {
  return env()
    .ADMIN_EMAILS.split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}
