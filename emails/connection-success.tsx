import { CTA, EmailLayout, H1, P } from "./components/layout";

export default function ConnectionSuccessEmail({ sources = ["Garmin"], url = "https://biow.es/app" }: { sources?: string[]; url?: string }) {
  const list = sources.join(", ");
  return (
    <EmailLayout preview={`${list} conectado correctamente`}>
      <H1>{list} conectado</H1>
      <P>Todo listo. Tus datos empezarán a llegar en segundo plano; los primeros suelen aparecer tras la siguiente sincronización de tu dispositivo (a menudo, tras la primera noche).</P>
      <CTA href={url}>Ver mi panel</CTA>
      <P muted>Puedes conectar más dispositivos o desconectarlos cuando quieras desde Dispositivos.</P>
    </EmailLayout>
  );
}
