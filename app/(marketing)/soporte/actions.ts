"use server";

import { z } from "zod";
import { db } from "@/lib/db";
import { sendEmail } from "@/lib/email/send";
import { LEGAL } from "@/lib/legal";
import { clientIp, rateLimit } from "@/lib/ratelimit";
import SupportMessageEmail from "@/emails/support-message";

const schema = z.object({
  name: z.string().trim().min(1, "Indica tu nombre").max(120),
  email: z.string().trim().email("Email no válido").max(200),
  topic: z.enum(["Conexión", "Cuenta", "Dispositivo biow", "Privacidad", "Otro"]),
  message: z.string().trim().min(10, "Cuéntanos un poco más").max(4000),
  website: z.string().max(0).optional(), // honeypot
});

export type SupportState = { ok: boolean; error?: string; fieldErrors?: Record<string, string> };

export async function sendSupportMessage(_prev: SupportState, form: FormData): Promise<SupportState> {
  const ip = await clientIp();
  const rl = await rateLimit("support", ip, 5, "1 h");
  if (!rl.success) return { ok: false, error: "Has enviado varios mensajes seguidos. Inténtalo de nuevo más tarde." };

  const parsed = schema.safeParse(Object.fromEntries(form));
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const i of parsed.error.issues) fieldErrors[String(i.path[0])] ??= i.message;
    return { ok: false, fieldErrors };
  }
  const { name, email, topic, message } = parsed.data;

  await db.auditLog.create({ data: { action: "support.message", target: email, meta: { topic } } });
  const res = await sendEmail({
    to: LEGAL.supportEmail,
    replyTo: email,
    subject: `[Soporte] ${topic} — ${name}`,
    react: SupportMessageEmail({ name, email, topic, message }),
    tags: [{ name: "type", value: "support" }],
  });
  if (!res.ok) return { ok: false, error: "No hemos podido enviar tu mensaje. Escríbenos a " + LEGAL.supportEmail };
  return { ok: true };
}
