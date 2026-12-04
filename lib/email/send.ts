import "server-only";
import { render } from "@react-email/render";
import { Resend } from "resend";
import type { ReactElement } from "react";

export type SendResult = { ok: boolean; id?: string; skipped?: boolean; error?: string };

let client: Resend | null = null;

/**
 * Envía un email transaccional con Resend. Sin RESEND_API_KEY no envía nada y
 * devuelve `skipped` (útil en local y mientras falte el dominio verificado).
 * Nunca registra el contenido ni el destinatario completo.
 */
export async function sendEmail({
  to,
  subject,
  react,
  replyTo,
  tags,
}: {
  to: string;
  subject: string;
  react: ReactElement;
  replyTo?: string;
  tags?: { name: string; value: string }[];
}): Promise<SendResult> {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM ?? "biow <hola@biow.es>";
  if (!key) {
    if (process.env.NODE_ENV !== "test") console.warn(`[email] RESEND_API_KEY ausente: email "${tags?.[0]?.value ?? subject}" no enviado`);
    return { ok: true, skipped: true };
  }
  client ??= new Resend(key);
  try {
    const html = await render(react);
    const text = await render(react, { plainText: true });
    const { data, error } = await client.emails.send({ from, to, subject, html, text, replyTo, tags });
    if (error) return { ok: false, error: error.message };
    return { ok: true, id: data?.id };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "send failed" };
  }
}
