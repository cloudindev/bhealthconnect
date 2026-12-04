import { Link, Text } from "@react-email/components";
import { Box, colors, CTA, EmailLayout, H1, P } from "./components/layout";

export default function InviteEmail({
  name = "Ana",
  url = "https://biow.es/connect/TOKEN",
  appUrl = "https://biow.es/connect/TOKEN?method=app",
  expiresAt = new Date(Date.now() + 30 * 86400000),
}: {
  name?: string;
  url?: string;
  appUrl?: string;
  expiresAt?: Date;
}) {
  const until = new Intl.DateTimeFormat("es-ES", { day: "numeric", month: "long" }).format(expiresAt);
  return (
    <EmailLayout preview="Conecta tu reloj una vez y sigue tu evolución con biow">
      <H1>Conecta tu reloj con biow</H1>
      <P>{name ? `Hola ${name}, ` : "Hola, "}el equipo de biow te invita a conectar tus wearables. Solo tienes que autorizarlos una vez: a partir de ahí tus datos llegarán solos, sin volver a entrar.</P>
      <CTA href={url}>Conectar mi dispositivo</CTA>
      <P muted>Funciona con Garmin, Oura, Fitbit, Polar, Withings y más. El enlace es personal y vale hasta el {until}.</P>
      <Box>
        <Text style={{ color: colors.text, fontSize: 14, fontWeight: 600, margin: "0 0 6px" }}>¿Usas iPhone (Apple Health) o Android (Health Connect)?</Text>
        <Text style={{ color: colors.muted, fontSize: 14, lineHeight: "22px", margin: 0 }}>
          Conéctalos con la app gratuita de ROOK, nuestro proveedor de integración:{" "}
          <Link href={appUrl} style={{ color: colors.brand }}>
            vincular con la app
          </Link>
          .
        </Text>
      </Box>
      <P muted>Antes de conectar te pediremos tu consentimiento. Puedes retirarlo cuando quieras.</P>
    </EmailLayout>
  );
}
