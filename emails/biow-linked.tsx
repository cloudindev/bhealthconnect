import { Box, CTA, EmailLayout, H1, P } from "./components/layout";

export default function BiowLinkedEmail({ serial = "BW12345678", url = "https://biow.es/app/dispositivos", hasProof = true }: { serial?: string; url?: string; hasProof?: boolean }) {
  return (
    <EmailLayout preview={`Tu biow ${serial} está vinculado`}>
      <H1>Tu biow está vinculado</H1>
      <P>Hemos registrado el dispositivo con número de serie {serial} en tu cuenta.</P>
      <Box>
        <P>
          {hasProof
            ? "Revisaremos la prueba de compra en breve y te avisaremos cuando quede verificado."
            : "Si quieres que lo verifiquemos, sube una foto del ticket o de la factura desde Dispositivos."}
        </P>
      </Box>
      <P muted>Pronto podrás ver cómo tu biow influye en tu descanso y recuperación.</P>
      <CTA href={url}>Ver mis dispositivos</CTA>
    </EmailLayout>
  );
}
