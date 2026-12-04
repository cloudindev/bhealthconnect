import { CTA, EmailLayout, H1, P } from "./components/layout";

export default function BiowReviewedEmail({
  serial = "BW12345678",
  verified = true,
  reason,
  url = "https://biow.es/app/dispositivos",
}: {
  serial?: string;
  verified?: boolean;
  reason?: string | null;
  url?: string;
}) {
  return verified ? (
    <EmailLayout preview={`Tu biow ${serial} está verificado`}>
      <H1>Tu biow está verificado</H1>
      <P>Hemos comprobado la prueba de compra del dispositivo {serial}. Ya está activo en tu cuenta.</P>
      <P muted>Pronto podrás ver cómo tu biow influye en tu descanso y recuperación.</P>
      <CTA href={url}>Ver mis dispositivos</CTA>
    </EmailLayout>
  ) : (
    <EmailLayout preview={`No hemos podido verificar tu biow ${serial}`}>
      <H1>No hemos podido verificar tu biow</H1>
      <P>Hemos revisado la prueba de compra del dispositivo {serial} y no hemos podido validarla.</P>
      {reason && <P>Motivo: {reason}</P>}
      <P>Puedes subir otra foto del ticket o de la factura desde Dispositivos y volveremos a revisarla.</P>
      <CTA href={url}>Subir otra prueba</CTA>
    </EmailLayout>
  );
}
