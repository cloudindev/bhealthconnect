import { CTA, EmailLayout, H1, P } from "./components/layout";

export default function ReminderEmail({ name, url = "https://biow.es/app/dispositivos", attempt = 1 }: { name?: string; url?: string; attempt?: number }) {
  return (
    <EmailLayout preview="Conecta tu reloj y empieza a ver tu evolución">
      <H1>{attempt > 1 ? "¿Te ayudamos a conectar tu reloj?" : "Conecta tu reloj en un minuto"}</H1>
      <P>{name ? `Hola ${name}, ` : "Hola, "}todavía no has conectado ningún wearable a biow. Solo tienes que autorizarlo una vez y tus datos de sueño, actividad y corazón llegarán solos.</P>
      <CTA href={url}>Conectar mi dispositivo</CTA>
      <P muted>Funciona con Garmin, Oura, Fitbit, Polar, Withings, Apple Health y Health Connect. Si necesitas ayuda, responde a este email.</P>
    </EmailLayout>
  );
}
