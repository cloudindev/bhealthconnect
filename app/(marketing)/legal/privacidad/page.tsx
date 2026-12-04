import type { Metadata } from "next";
import Link from "next/link";
import { ProsePage } from "@/components/marketing/prose-page";
import { LEGAL } from "@/lib/legal";

export const metadata: Metadata = { title: "Política de privacidad" };

export default function PrivacyPolicyPage() {
  return (
    <ProsePage eyebrow="Legal" title="Política de privacidad" updated={LEGAL.updated}>
      <p>
        En biow Health Connect tratamos datos relativos a la salud, que el RGPD considera una <strong>categoría especial</strong> (art. 9).
        Por eso solo los tratamos con tu <strong>consentimiento explícito</strong>, para fines concretos y con medidas de seguridad reforzadas.
        Versión del texto: <code className="font-mono text-foreground">{LEGAL.consentVersion}</code>.
      </p>

      <h2>1. Responsable del tratamiento</h2>
      <p>
        {LEGAL.controller}, NIF {LEGAL.taxId}, con domicilio en {LEGAL.address}. Contacto: <a href={`mailto:${LEGAL.email}`}>{LEGAL.email}</a>.
      </p>

      <h2>2. Qué datos tratamos</h2>
      <ul>
        <li><strong>Cuenta:</strong> email, nombre, zona horaria, idioma y, si la subes, foto de perfil.</li>
        <li>
          <strong>Datos de wearables</strong> (si das el consentimiento a): sueño, frecuencia cardiaca, HRV, actividad, estrés, composición corporal,
          tensión, glucosa, temperatura y otros que aporte cada dispositivo, tanto en bruto como normalizados.
        </li>
        <li><strong>Dispositivo biow:</strong> número de serie, modelo, fecha de compra y, opcionalmente, foto de la etiqueta o factura.</li>
        <li><strong>Consentimientos:</strong> versión aceptada, fecha, IP y navegador, para poder demostrarlos.</li>
        <li><strong>Técnicos:</strong> registros de seguridad y auditoría (sin el contenido de tus datos de salud).</li>
      </ul>

      <h2>3. Finalidades y bases jurídicas</h2>
      <table>
        <thead>
          <tr><th>Finalidad</th><th>Base jurídica</th></tr>
        </thead>
        <tbody>
          <tr><td>Prestar el servicio y gestionar tu cuenta</td><td>Ejecución del contrato (art. 6.1.b)</td></tr>
          <tr><td>(a) Recoger y mostrarte tus datos de wearables</td><td>Consentimiento explícito (art. 9.2.a), obligatorio para conectar dispositivos</td></tr>
          <tr><td>(b) Uso anonimizado y agregado para mejorar el producto</td><td>Consentimiento explícito, opcional</td></tr>
          <tr><td>(c) Comunicaciones y resumen semanal</td><td>Consentimiento, opcional</td></tr>
          <tr><td>Seguridad, prevención del fraude y auditoría</td><td>Interés legítimo y obligación legal</td></tr>
        </tbody>
      </table>
      <p>Cada consentimiento es independiente y puedes retirarlo en cualquier momento desde <Link href="/app/privacidad">Privacidad</Link>, sin que afecte a la licitud del tratamiento previo.</p>

      <h2>4. Minimización: qué compartimos y con quién</h2>
      <p>
        Para conectar tus dispositivos usamos <strong>ROOK</strong> (Rookmotion), que actúa como encargado del tratamiento. A ROOK solo le enviamos un
        <strong> identificador opaco</strong> generado por nosotros: nunca tu email ni tu nombre.
      </p>
      <p>Otros encargados: Supabase (base de datos y autenticación, región UE), Vercel (alojamiento, región UE) y Resend (envío de emails). Todos tienen contratos de encargo (DPA) y garantías adecuadas.</p>
      <p>No vendemos tus datos ni los usamos para publicidad.</p>

      <h2>5. Transferencias internacionales</h2>
      <p>Los datos se alojan en la UE. Si algún proveedor accede desde fuera del EEE, lo hace con cláusulas contractuales tipo de la Comisión Europea y medidas complementarias.</p>

      <h2>6. Conservación</h2>
      <p>Mientras mantengas la cuenta. Si la eliminas, borramos tus datos y archivos y revocamos el acceso en ROOK. Solo conservamos un registro mínimo de auditoría (sin datos de salud) durante los plazos legales.</p>

      <h2>7. Tus derechos</h2>
      <p>
        Acceso, rectificación, supresión, oposición, limitación, portabilidad y retirada del consentimiento. Desde tu panel puedes <strong>descargar todos tus datos</strong> y
        <strong> eliminar tu cuenta</strong> en un clic. También puedes escribir a <a href={`mailto:${LEGAL.email}`}>{LEGAL.email}</a> y reclamar ante la
        Agencia Española de Protección de Datos (aepd.es).
      </p>

      <h2>8. Seguridad</h2>
      <p>Cifrado TLS en tránsito y cifrado en reposo, aislamiento por usuario (Row Level Security), cifrado AES-256-GCM a nivel de campo para datos sensibles, control de accesos y registros de auditoría. Más detalle en <Link href="/privacidad-y-seguridad">Privacidad y seguridad</Link>.</p>

      <h2>9. Aviso</h2>
      <p>biow Health Connect ofrece información de bienestar y no es un producto sanitario: no diagnostica ni sustituye el consejo médico.</p>
    </ProsePage>
  );
}
