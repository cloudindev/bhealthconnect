import type { Metadata } from "next";
import { ProsePage } from "@/components/marketing/prose-page";
import { LEGAL } from "@/lib/legal";

export const metadata: Metadata = { title: "Política de cookies" };

export default function CookiesPage() {
  return (
    <ProsePage eyebrow="Legal" title="Política de cookies" updated={LEGAL.updated}>
      <p>Solo usamos <strong>cookies técnicas estrictamente necesarias</strong>, que no requieren consentimiento. No usamos cookies publicitarias ni de seguimiento. La analítica, si se activa, es sin cookies (Vercel Analytics) y agregada.</p>
      <table>
        <thead>
          <tr><th>Cookie</th><th>Finalidad</th><th>Duración</th></tr>
        </thead>
        <tbody>
          <tr><td><code>sb-*-auth-token</code></td><td>Mantener tu sesión iniciada (Supabase Auth)</td><td>Sesión / hasta cerrar sesión</td></tr>
          <tr><td><code>NEXT_LOCALE</code></td><td>Recordar tu idioma</td><td>1 año</td></tr>
          <tr><td><code>bhc_return</code></td><td>Volver al paso correcto tras autorizar un wearable</td><td>30 minutos</td></tr>
          <tr><td><code>bhc_invite</code></td><td>Mantener el flujo de invitación por email</td><td>1 día</td></tr>
        </tbody>
      </table>
      <p>Si en el futuro añadimos analítica no esencial, te pediremos consentimiento con un banner antes de activarla.</p>
    </ProsePage>
  );
}
