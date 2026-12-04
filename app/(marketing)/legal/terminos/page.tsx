import type { Metadata } from "next";
import { ProsePage } from "@/components/marketing/prose-page";
import { LEGAL } from "@/lib/legal";

export const metadata: Metadata = { title: "Términos de uso" };

export default function TermsPage() {
  return (
    <ProsePage eyebrow="Legal" title="Términos de uso" updated={LEGAL.updated}>
      <h2>1. Objeto</h2>
      <p>Estos términos regulan el uso de biow Health Connect, el servicio de {LEGAL.controller} que permite conectar wearables, vincular dispositivos biow y consultar la evolución de tus datos de bienestar.</p>
      <h2>2. Cuenta</h2>
      <p>Debes ser mayor de edad y dar datos veraces. Eres responsable de custodiar tus credenciales. Podemos suspender cuentas que hagan un uso fraudulento o contrario a estos términos.</p>
      <h2>3. Naturaleza del servicio</h2>
      <p>El servicio ofrece <strong>información de bienestar</strong>. No es un producto sanitario, no diagnostica, no trata ni previene enfermedades y no sustituye el consejo de un profesional sanitario.</p>
      <h2>4. Servicios de terceros</h2>
      <p>La conexión con wearables depende de ROOK y de los fabricantes (Garmin, Oura, Fitbit, etc.). No respondemos de interrupciones o cambios en sus servicios, aunque haremos lo razonable para mantener la sincronización.</p>
      <h2>5. Dispositivo biow</h2>
      <p>La vinculación del dispositivo biow es un registro asociado a tu cuenta. Podemos pedirte una prueba de compra para verificarlo. No altera la garantía del producto.</p>
      <h2>6. Propiedad intelectual</h2>
      <p>El software, el diseño y las marcas son de biow o de sus licenciantes. Tus datos son tuyos y puedes exportarlos en cualquier momento.</p>
      <h2>7. Responsabilidad</h2>
      <p>En la medida en que lo permita la ley, no respondemos de decisiones tomadas a partir de la información mostrada ni de daños indirectos.</p>
      <h2>8. Baja</h2>
      <p>Puedes eliminar tu cuenta cuando quieras desde Privacidad. Se revoca el acceso a tus dispositivos y se borran tus datos.</p>
      <h2>9. Ley aplicable</h2>
      <p>Legislación española. Para consumidores, los juzgados de su domicilio.</p>
    </ProsePage>
  );
}
