import { CTA, EmailLayout, H1, P } from "./components/layout";

export default function ReconnectEmail({ source = "Garmin", reason = "permission", url = "https://biow.es/app/dispositivos" }: { source?: string; reason?: "permission" | "stalled"; url?: string }) {
  return (
    <EmailLayout preview={`Vuelve a conectar tu ${source}`}>
      <H1>Vuelve a conectar tu {source}</H1>
      <P>
        {reason === "permission"
          ? `Hemos perdido el permiso para recibir los datos de tu ${source}. Suele pasar al cambiar la contraseña o revocar el acceso desde la app del fabricante.`
          : `Hace días que no recibimos datos de tu ${source}. A veces basta con abrir su app para que sincronice; si no, vuelve a autorizarlo.`}
      </P>
      <CTA href={url}>Volver a conectar</CTA>
      <P muted>Solo te llevará un minuto. Si ya no usas este dispositivo, puedes desconectarlo desde Dispositivos.</P>
    </EmailLayout>
  );
}
