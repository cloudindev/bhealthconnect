import { CTA, EmailLayout, H1, P } from "../components/layout";

/**
 * Plantillas de Supabase Auth. Se renderizan a `supabase/templates/*.html` con
 * `pnpm email:supabase` y se pegan en Supabase → Authentication → Email Templates.
 * Las variables `{{ .X }}` son de Supabase (Go templates) y se dejan tal cual.
 * Enlazan a /auth/callback con token_hash: funciona aunque se abra en otro navegador.
 */
const link = (type: string, next: string) => `{{ .SiteURL }}/auth/callback?token_hash={{ .TokenHash }}&type=${type}&next=${next}`;

function Fallback({ href }: { href: string }) {
  return (
    <P muted>
      Si el botón no funciona, copia este enlace en tu navegador:
      <br />
      <span style={{ wordBreak: "break-all" }}>{href}</span>
    </P>
  );
}

export function ConfirmSignupEmail() {
  const href = link("email", "/app/onboarding");
  return (
    <EmailLayout preview="Confirma tu email para empezar con biow Health Connect">
      <H1>Confirma tu email</H1>
      <P>Gracias por crear tu cuenta en biow Health Connect. Confirma que este email es tuyo para empezar a conectar tus wearables.</P>
      <CTA href={href}>Confirmar email</CTA>
      <Fallback href={href} />
      <P muted>Si no has creado ninguna cuenta, ignora este mensaje.</P>
    </EmailLayout>
  );
}

export function MagicLinkEmail() {
  const href = link("email", "/app");
  return (
    <EmailLayout preview="Tu enlace para entrar en biow Health Connect">
      <H1>Tu enlace de acceso</H1>
      <P>Pulsa el botón para entrar en biow Health Connect. El enlace caduca en una hora y solo puede usarse una vez.</P>
      <CTA href={href}>Entrar en biow</CTA>
      <Fallback href={href} />
      <P muted>Si no lo has pedido tú, ignora este mensaje: nadie podrá entrar sin acceso a tu email.</P>
    </EmailLayout>
  );
}

export function RecoveryEmail() {
  const href = link("recovery", "/restablecer");
  return (
    <EmailLayout preview="Restablece tu contraseña de biow Health Connect">
      <H1>Restablece tu contraseña</H1>
      <P>Hemos recibido una solicitud para cambiar la contraseña de tu cuenta. El enlace caduca en una hora.</P>
      <CTA href={href}>Elegir nueva contraseña</CTA>
      <Fallback href={href} />
      <P muted>Si no lo has pedido tú, ignora este mensaje: tu contraseña no cambiará.</P>
    </EmailLayout>
  );
}

export function EmailChangeEmail() {
  const href = link("email_change", "/app/ajustes");
  return (
    <EmailLayout preview="Confirma tu nuevo email">
      <H1>Confirma tu nuevo email</H1>
      <P>{"Has pedido cambiar el email de tu cuenta de {{ .Email }} a {{ .NewEmail }}. Confírmalo para aplicar el cambio."}</P>
      <CTA href={href}>Confirmar cambio</CTA>
      <Fallback href={href} />
      <P muted>Si no lo has pedido tú, responde a este email y revisaremos tu cuenta.</P>
    </EmailLayout>
  );
}

export const AUTH_TEMPLATES = {
  "confirm-signup": { subject: "Confirma tu email · biow", Component: ConfirmSignupEmail },
  "magic-link": { subject: "Tu enlace para entrar en biow", Component: MagicLinkEmail },
  recovery: { subject: "Restablece tu contraseña · biow", Component: RecoveryEmail },
  "email-change": { subject: "Confirma tu nuevo email · biow", Component: EmailChangeEmail },
} as const;
