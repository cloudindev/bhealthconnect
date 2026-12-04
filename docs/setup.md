# Puesta en marcha y despliegue

Guía para levantar biow Health Connect en local y en producción (Vercel + Supabase + Resend + ROOK).
Nunca pegues valores reales en este repositorio: los secretos viven solo en `.env.local` (ignorado por git) y en las variables de entorno de Vercel.

## 1. Requisitos

- Node 22 y pnpm 10.
- Un proyecto de Supabase en la UE (este usa `eu-west-1`).
- Una cuenta de Vercel con el repositorio conectado (región de funciones `fra1`, ya fijada en `vercel.json`).
- Una cuenta de Resend con el dominio `biow.es` verificado (SPF, DKIM).
- Acceso al portal de ROOK (sandbox y producción). Ver [`rook-portal.md`](rook-portal.md).

## 2. Local

```bash
pnpm install
cp .env.example .env.local      # rellena los valores
pnpm db:migrate                  # migraciones + RLS + triggers + buckets de Storage
pnpm db:seed                     # opcional: cuenta demo con 90 días de datos simulados
pnpm dev                         # http://localhost:3333
```

Con `ROOK_MOCK=true` no se llama a ROOK: la pantalla del fabricante se simula en `/connect/mock-authorize` y, al autorizar, se generan 90 días de histórico (`MOCK_BACKFILL_DAYS`).

Para probar contra el sandbox real de ROOK pon `ROOK_MOCK=false`. Las llamadas a la API funcionan desde local. Lo que no funciona en local:
- **Autorizar un wearable real.** El fabricante redirige a `NEXT_PUBLIC_APP_URL/connect/callback/…`, que tiene que ser una URL pública con HTTPS.
- **El binding de la ROOK App.** El cortafuegos de ROOK responde 403 si las URLs del `metadata` son `localhost`.
- **Recibir webhooks.** ROOK solo puede enviarlos a una URL pública.

Para todo eso, usa un deploy de Vercel (preview o producción) o un túnel HTTPS (por ejemplo `cloudflared tunnel --url http://localhost:3333`). Pon la URL del túnel en `NEXT_PUBLIC_APP_URL` y en el portal de ROOK.

Comprobaciones contra ROOK:

```bash
pnpm rook:check     # credenciales (200 = válidas; 401 = inválidas)
pnpm rook:smoke     # recorre la API con un usuario desechable (solo sandbox)
```

## 3. Variables de entorno

Dalas de alta en Vercel → Project → Settings → Environment Variables. En **Production** van los valores de producción. En **Preview** puedes usar los mismos de Supabase con ROOK en sandbox.

| Variable | Dónde se obtiene | Notas |
| --- | --- | --- |
| `NEXT_PUBLIC_APP_URL` | Tu dominio | `https://connect.biow.es` (o el dominio elegido). Sin barra final. Base de todos los enlaces de email y del `redirect_url` de ROOK. |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase → Project Settings → API | Pública. |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase → API Keys → Publishable | Pública (respeta RLS). |
| `SUPABASE_SECRET_KEY` | Supabase → API Keys → Secret | **Solo servidor.** Ignora RLS. Nunca con prefijo `NEXT_PUBLIC_`. |
| `DATABASE_URL` | Supabase → Connect → Transaction pooler (6543) | Añade `?pgbouncer=true&connection_limit=1`. |
| `DIRECT_URL` | Supabase → Connect → Session pooler (5432) | Para migraciones y scripts. |
| `APP_ENCRYPTION_KEY` | `openssl rand -base64 32` | 32 bytes en base64. Firma cookies de conexión y cifra campos (AES-256-GCM). Cambiarla invalida las sesiones de `/connect/*` en curso. |
| `INVITE_TOKEN_TTL_DAYS` | — | Por defecto 30. |
| `RESEND_API_KEY` | Resend → API Keys | Sin ella no se envía ningún email (solo se avisa en el log). |
| `EMAIL_FROM` | — | `biow <hola@biow.es>` (dominio verificado en Resend). |
| `ROOK_ENV` | — | `sandbox` o `production`. |
| `ROOK_CLIENT_UUID` / `ROOK_SECRET_KEY` | Portal de ROOK → Credentials | Distintos en sandbox y producción. |
| `ROOK_WEBHOOK_SIGNING_KEY` | Portal de ROOK → Webhooks | **Obligatoria en producción**: sin ella se rechazan todos los webhooks. |
| `ROOK_MOCK` | — | `false` en Vercel. |
| `CRON_SECRET` | `openssl rand -hex 32` | Vercel la envía como `Authorization: Bearer` a los crons. |
| `INVITES_API_KEY` | `openssl rand -hex 32` | Para `POST /api/v1/invites` (integraciones de biow). |
| `ADMIN_EMAILS` | — | Lista separada por comas. Esas cuentas pasan a ADMIN al entrar. |
| `BIOW_SERIAL_REGEX` | — | Opcional. Por defecto `^[A-Z0-9]{6,20}$`. |
| `FEATURE_WHOOP` / `FEATURE_DEXCOM` | — | `true` solo cuando ROOK lo haya habilitado (ver `rook-portal.md`). |
| `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` | Upstash (región UE) | Opcional, recomendado en producción: rate limit compartido entre instancias. |
| `ANALYTICS_MIN_COHORT` | — | Por defecto 5. |
| `MOCK_BACKFILL_DAYS` | — | Solo en modo mock. |

## 4. Supabase

1. **Migraciones.** `pnpm db:migrate` (usa `DIRECT_URL`). Incluyen el esquema, las políticas RLS (`supabase/sql/rls.sql`), el trigger que crea el perfil al registrarse (`triggers.sql`) y los buckets privados `biow-proofs` y `avatars` con sus políticas (`storage.sql`).
2. **Authentication → URL Configuration.**
   - Site URL: `https://<tu-dominio>` (en local, `http://localhost:3333`).
   - Redirect URLs: `https://<tu-dominio>/**`, `https://*-<tu-equipo>.vercel.app/**` (previews) y `http://localhost:3333/**`.
3. **Authentication → Providers → Email.** Activa *Confirm email*. Pon la longitud mínima de contraseña en 8 caracteres, igual que la validación de la app.
4. **Authentication → SMTP Settings.** Activa *Custom SMTP* con Resend:
   - Host `smtp.resend.com`, puerto 465, usuario `resend`, contraseña = una API key de Resend.
   - Remitente `hola@biow.es`, nombre `biow`.
   - Sin esto, Supabase usa su SMTP de pruebas (muy limitado y sin marca).
5. **Authentication → Email Templates.** Ejecuta `pnpm email:supabase` y pega cada fichero:

   | Plantilla de Supabase | Fichero | Asunto (`supabase/templates/subjects.json`) |
   | --- | --- | --- |
   | Confirm signup | `confirm-signup.html` | Confirma tu email · biow |
   | Magic Link | `magic-link.html` | Tu enlace para entrar en biow |
   | Reset Password | `recovery.html` | Restablece tu contraseña · biow |
   | Change Email Address | `email-change.html` | Confirma tu nuevo email · biow |

   Los enlaces usan `{{ .SiteURL }}`, así que la Site URL tiene que ser la del entorno.
6. **Rate limits** (Authentication → Rate Limits): sube los emails por hora a lo que permita tu plan de Resend.

## 5. Vercel

1. Importa el repositorio de GitHub. `vercel.json` fija el framework (Next.js), la instalación y el build: en Settings → Build & Deployment, deja **Output Directory** y **Root Directory** sin override. Si el preset no es Next.js, Vercel despliega solo `middleware.ts` como «Routing Middleware» y todo da 500 `MIDDLEWARE_INVOCATION_FAILED` o 404.
2. Añade las variables de la sección 3 (Production y Preview).
3. Los crons de `vercel.json` se activan solos en producción. Todos llevan `Authorization: Bearer $CRON_SECRET`.

   | Ruta | Horario (UTC) | Qué hace |
   | --- | --- | --- |
   | `/api/cron/reconcile` | 03:30 | Pide por API los resúmenes de ayer y anteayer de las cuentas con conexiones activas (idempotente: rellena huecos si se perdió un webhook). |
   | `/api/cron/resend` | 04:00 | Pide a ROOK que reenvíe las notificaciones rechazadas de las últimas 48 h. |
   | `/api/cron/reminders` | 09:00 | Recordatorios de conexión (días 3, 7 y 14), reenvío de invitaciones sin abrir (días 3 y 7) y emails de reconexión pendientes. |
   | `/api/cron/weekly` | lunes 08:00 | Resumen semanal, solo para quien tiene el consentimiento de marketing. |

4. **Dominio.** Añade `connect.biow.es` (o el elegido) en Vercel → Domains y crea el CNAME en el DNS de biow.es. Cuando resuelva, actualiza `NEXT_PUBLIC_APP_URL`, la Site URL de Supabase y las URLs del portal de ROOK.
5. **Analítica.** Si quieres medir visitas, usa Vercel Web Analytics (sin cookies, no necesita banner). Si se añade otra analítica con cookies, hace falta un banner de consentimiento.

## 6. Resend

- Verifica `biow.es` (registros SPF, DKIM y, recomendado, DMARC `p=quarantine`).
- Crea dos API keys: una para la app (`RESEND_API_KEY`, permiso *Sending access*) y otra para el SMTP de Supabase.
- Vista previa de los emails transaccionales: `pnpm email:dev`.

## 7. Paso a producción

Haz las comprobaciones en este orden:

1. `pnpm lint && pnpm typecheck && pnpm test` en verde; `pnpm test:e2e` contra un preview.
2. Variables de Vercel en Production revisadas: `ROOK_ENV=production`, credenciales de producción de ROOK, `ROOK_WEBHOOK_SIGNING_KEY`, `ROOK_MOCK=false`, `NEXT_PUBLIC_APP_URL` con el dominio final.
3. Portal de ROOK de producción configurado ([`rook-portal.md`](rook-portal.md)).
4. `pnpm rook:check` con las credenciales de producción (desde una shell con esas variables, no las guardes en local).
5. Prueba real: crea una cuenta, conecta un wearable propio y comprueba:
   - el callback marca la conexión;
   - llega el webhook (Admin → Integración: firma *válida*);
   - aparecen datos en el panel al día siguiente o al sincronizar el reloj.
6. Prueba de la ROOK App: vincula Apple Health o Health Connect con el QR.
7. Prueba de privacidad: exporta tus datos y elimina la cuenta de prueba; comprueba en Admin → Auditoría la entrada `account.deleted`.
8. Textos legales: rellena los datos del responsable en `lib/legal.ts` (ver [`compliance.md`](compliance.md)).
9. Rota cualquier credencial que se haya compartido por canales no seguros durante el desarrollo.

## 8. Operación

- **Webhooks con error:** Admin → Integración → *Reprocesar*. Para un usuario entero: ficha del usuario → *Reprocesar datos* o `pnpm reprocess --user <email>`.
- **Incidencias de ROOK** (fuente desconectada, permisos revocados): Admin → Incidencias. Desde ahí se puede reenviar el email de reconexión.
- **Borrado pendiente en ROOK:** si al eliminar una cuenta falla la revocación, aparece la incidencia `account_deleted_rook_pending` con el `user_id` que hay que pedir a ROOK que borre.
- **Logs:** la app nunca registra payloads, tokens ni claves. Los avisos llevan prefijos como `[webhook:data]`, `[cron:reconcile]`, `[ingest]` y `[email]`.
