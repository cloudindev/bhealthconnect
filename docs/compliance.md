# Cumplimiento (RGPD y LOPDGDD)

Resumen técnico de cómo trata datos biow Health Connect, para el registro de actividades, la evaluación de impacto (EIPD) y los contratos con encargados.
No sustituye al asesoramiento legal: los apartados marcados **PENDIENTE** los tiene que decidir o completar biow.

## 1. Roles

| Parte | Rol | Qué hace |
| --- | --- | --- |
| **biow** (biow.es) | Responsable del tratamiento | Decide los fines: mostrar al usuario la evolución de sus datos de wearables y vincular su biow. |
| **Cloudin** | Encargado | Desarrolla y opera la plataforma. **PENDIENTE:** contrato de encargo (art. 28) con biow. |
| **ROOK** (Tryrook) | Encargado | Agrega los datos de los fabricantes y los envía a biow. **PENDIENTE:** firmar su DPA y confirmar la ubicación de los datos y las transferencias internacionales (cláusulas contractuales tipo si hay datos fuera del EEE). |
| **Supabase** | Subencargado | Base de datos, autenticación y archivos, en la UE (`eu-west-1`, Irlanda). DPA en su web. |
| **Vercel** | Subencargado | Hosting y funciones, en la UE (`fra1`, Fráncfort). DPA en su web. Los logs de Vercel pueden salir del EEE: la app no escribe datos personales en ellos. |
| **Resend** | Subencargado | Envío de emails (dirección y contenido del email). DPA en su web. |
| **Upstash** (opcional) | Subencargado | Contadores de rate limit con la IP como clave, que caducan en minutos. Usar la región UE. |
| Fabricantes (Garmin, Oura, Fitbit/Google, Google Health, Polar, Withings, Apple y Google vía la ROOK App) | Responsables independientes | El usuario les autoriza a compartir sus datos con ROOK desde sus propias pantallas. |

## 2. Datos tratados

| Categoría | Datos | Base jurídica | Dónde |
| --- | --- | --- | --- |
| Identificación y cuenta | Email, nombre (opcional), contraseña (solo el hash, en Supabase Auth), zona horaria, idioma, preferencias, figura del panel (mujer u hombre, opcional, solo para la silueta del Inicio) | Ejecución del contrato (art. 6.1.b) | `auth.users`, `profiles` |
| **Datos de salud** (categoría especial) | Sueño, frecuencia cardiaca y HRV, actividad, composición corporal, SpO₂, glucosa (si se activa Dexcom), tal como los envían los wearables | **Consentimiento explícito** (art. 9.2.a), ámbito a | `raw_payloads`, `daily_metrics`, `health_events` |
| Dispositivos | Wearables conectados (fuente, estado, fechas, nombre de los aparatos tal como los envía ROOK, p. ej. «iPhone de Ana»), número de serie del biow, modelo, fecha y foto o PDF del ticket de compra | Ejecución del contrato | `connections`, `biow_devices`, bucket privado `biow-proofs` |
| Consentimientos | Ámbitos aceptados, versión del texto, fecha de alta y de retirada | Obligación legal (art. 7.1, poder demostrar el consentimiento) | `consents` |
| Auditoría | Acciones de la cuenta y de los administradores (sin datos de salud), IP de forma transitoria para el rate limit | Interés legítimo (seguridad) | `audit_logs` |
| Comunicaciones | Envío de los emails transaccionales; resumen semanal | Contrato; consentimiento (ámbito c) para el resumen | Resend |

**Minimización.** A ROOK solo se envía el `rookUserId`, un UUID aleatorio sin relación con el email. Nunca se envían el email, el nombre ni otros datos. Los datos del biow se limitan al número de serie y la prueba de compra.

## 3. Consentimiento

Al empezar el onboarding o al aceptar una invitación se muestran casillas separadas, sin marcar:

- **a. `wearable_data`** (necesario para conectar wearables): recogida y tratamiento de los datos de salud de los wearables.
- **b. `research_anonymized`** (opcional): uso anonimizado y agregado. En el panel de admin solo se muestran agregados de cohortes de al menos 5 personas (`ANALYTICS_MIN_COHORT`).
- **c. `marketing`** (opcional): resumen semanal y novedades.

Cada cambio guarda una versión nueva con `version` = `LEGAL.consentVersion` y cierra la anterior. El historial está en Privacidad.

Retirar a es igual de fácil que darlo (un interruptor en Privacidad): revoca en ROOK todas las fuentes y deja de recibir datos. Retirar b o c tiene efecto inmediato.

Si el texto de los consentimientos cambia, sube `LEGAL.consentVersion` y documenta el cambio. **PENDIENTE:** decidir si un cambio de texto obliga a pedir de nuevo el consentimiento.

## 4. Derechos de los interesados

Todos se pueden ejercer sin intervención manual, desde **Panel → Privacidad**:

| Derecho | Cómo |
| --- | --- |
| Acceso y portabilidad (arts. 15 y 20) | **Descargar ZIP**: perfil, consentimientos, conexiones, biow, métricas (JSON y CSV), eventos, raws en JSONL y actividad de la cuenta. Se audita. |
| Rectificación (art. 16) | Ajustes (nombre, zona horaria, preferencias). El email se cambia con verificación de Supabase. |
| Supresión (art. 17) | **Eliminar mi cuenta**, ver la sección 5. También la puede ejecutar un admin a petición del usuario. |
| Retirada del consentimiento (art. 7.3) | Interruptores por ámbito. |
| Oposición o limitación | Por email a `LEGAL.email`. El admin puede desactivar la cuenta, lo que bloquea el acceso y conserva los datos. |

Las solicitudes por email las atiende biow en el plazo de un mes (art. 12.3).

## 5. Supresión

*Eliminar cuenta* ejecuta, en este orden (`lib/account/delete.ts`):

1. Revoca en ROOK todas las fuentes autorizadas.
2. Borra los archivos del usuario en Storage (pruebas de compra y avatar).
3. Envía el email de confirmación.
4. Borra las invitaciones y los raws asociados a su email o a su `rookUserId`.
5. Borra el usuario de Supabase Auth. En cascada se borran el perfil, las conexiones, las métricas, los eventos, los dispositivos biow, los consentimientos y las incidencias.
6. Deja un registro `account.deleted` en auditoría: solo el id interno, el motivo, las fuentes revocadas y el número de archivos. Sin email ni datos de salud.

Limitaciones conocidas:
- **ROOK.** La API no tiene borrado de usuario (`TODO(ROOK)`). Si alguna revocación falla, se abre la incidencia `account_deleted_rook_pending` para pedir el borrado a ROOK. **PENDIENTE:** fijar con ROOK en el DPA el plazo de supresión de sus copias.
- **Copias de seguridad de Supabase.** Los datos borrados salen de los backups cuando estos rotan: 7 días en el plan Pro, más con PITR. Hay que indicarlo en la política de privacidad.

## 6. Conservación

| Dato | Plazo |
| --- | --- |
| Cuenta y datos de salud | Mientras la cuenta exista. **PENDIENTE:** decidir si se eliminan las cuentas inactivas (por ejemplo, 24 meses sin acceso ni datos, con aviso previo). |
| Webhooks rechazados o de usuarios desconocidos | 30 días (purga diaria en `/api/cron/reconcile`). Los de usuarios desconocidos se guardan ya sin datos de salud. |
| Auditoría | Sin datos de salud. **PENDIENTE:** plazo (se sugieren 2 años). |
| Invitaciones | Caducan a los 30 días (`INVITE_TOKEN_TTL_DAYS`). Se borran al eliminar la cuenta. |
| Emails en Resend | Según la retención de Resend (30 días de logs por defecto). |

## 7. Seguridad (art. 32)

- **Ubicación.** Datos en la UE (Supabase en Irlanda, funciones de Vercel en Fráncfort). TLS en todo el tráfico. HSTS con preload.
- **Cifrado en reposo.**
  - Lo proporciona Supabase (AES-256) para la base de datos y Storage.
  - Hay utilidades de cifrado por campo con AES-256-GCM y `APP_ENCRYPTION_KEY`, pero hoy ningún campo las necesita (decisión 35).
  - Los tokens de invitación se guardan solo como hash SHA-256.
- **Control de acceso.**
  - RLS en todas las tablas: cada usuario solo ve sus filas (lo demuestra el test E2E `rls.spec.ts`).
  - Comprobaciones en servidor en cada página, acción y ruta.
  - La clave secreta de Supabase solo existe en el servidor.
  - Los admins se definen por `ADMIN_EMAILS` o por un cambio de rol, que queda auditado. Cada vez que un admin ve el panel de un usuario o una prueba de compra, queda auditado.
- **Archivos.** Bucket privado. Las pruebas se sirven con URL firmada de 5 minutos solo al propietario o a un admin. Tipos y tamaño limitados (JPG, PNG, WEBP, HEIC o PDF, 10 MB).
- **Webhooks.**
  - Firma HMAC verificada en tiempo constante y `client_uuid` comprobado.
  - Límite de tamaño y rate limit.
  - En producción se rechazan siempre los no firmados.
- **Rate limits.** En el login (por IP y por IP+email), el magic link, `/connect/*`, los webhooks y la API de invitaciones.
- **Cabeceras.** CSP, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` y `X-Content-Type-Options`.
- **Logs.** Nunca se registran payloads, tokens, claves ni emails completos.
- **Secretos.** Solo en `.env.local` (fuera de git) y en Vercel. Antes de cada commit se buscan secretos.

## 8. Otros puntos

- **EIPD.** Hay tratamiento a gran escala de datos de salud y uso de tecnología nueva, así que se recomienda hacer una evaluación de impacto (art. 35) antes de abrir al público. **PENDIENTE (biow).**
- **DPO.** Se recomienda valorar si hace falta designarlo (art. 37: tratamiento a gran escala de categorías especiales). **PENDIENTE (biow).**
- **Registro de actividades** (art. 30). Las secciones 1, 2 y 6 sirven de base.
- **Sin diagnóstico.** La app muestra tendencias y un índice de recuperación con fines informativos. Todas las páginas del panel llevan un aviso fijo de que no es un producto sanitario.
- **Menores.** El servicio no está dirigido a menores de 14 años (art. 7 LOPDGDD). **PENDIENTE:** recogerlo en los términos.
- **Cookies.** Solo hay cookies técnicas (sesión), así que no hace falta banner. Si se añade analítica con cookies, habrá que añadirlo.
- **Textos legales.** Rellena `lib/legal.ts`: razón social, NIF, domicilio y email del DPO. Revisa `/legal/privacidad`, `/legal/terminos` y `/legal/cookies` con asesoría legal.
