import { EmailLayout, H1, P } from "./components/layout";

export default function AccountDeletedEmail({ name, supportEmail = "hola@biow.es" }: { name?: string; supportEmail?: string }) {
  return (
    <EmailLayout preview="Tu cuenta de biow Health Connect se ha eliminado">
      <H1>Tu cuenta se ha eliminado</H1>
      <P>{name ? `Hola ${name}, ` : "Hola, "}hemos eliminado tu cuenta de biow Health Connect junto con tus datos de wearables, tus dispositivos biow vinculados y los archivos que subiste.</P>
      <P>También hemos revocado el acceso de biow a tus wearables. Si quieres, puedes quitar biow (o ROOK) de las apps conectadas en la app de cada fabricante.</P>
      <P muted>Conservamos únicamente un registro técnico mínimo de la operación, como exige la normativa. Si no has sido tú, escríbenos a {supportEmail}.</P>
    </EmailLayout>
  );
}
