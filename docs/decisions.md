# Registro de decisiones

Decisiones no cubiertas (o ajustadas) respecto al prompt original. Se elige siempre la opción más simple y segura.

| # | Fecha | Decisión | Motivo |
|---|---|---|---|
| 1 | 2026-12-04 | `DATABASE_URL` usa el **transaction pooler compartido** (`aws-0-eu-west-1.pooler.supabase.com:6543`, usuario `postgres.<ref>`) en lugar del pooler dedicado `db.<ref>.supabase.co:6543`. | El host dedicado solo publica registro AAAA (IPv6). Las funciones de Vercel no tienen salida IPv6, así que fallaría en producción. El compartido es IPv4 y se ha verificado. Si se contrata el add-on IPv4 de Supabase, se puede volver al dedicado sin tocar código. |
| 2 | 2026-12-04 | Prisma 6 (no 7). | API estable con `directUrl`; Prisma 7 exige driver adapters y `prisma.config.ts`. Migración futura sin impacto en el dominio. |
| 3 | 2026-12-04 | Tablas en `snake_case` (`@@map`), columnas en `camelCase`. | Políticas RLS legibles sin perder la correspondencia con el modelo Prisma. |
| 4 | 2026-12-04 | El trigger `on_auth_user_created` crea el perfil con rol `USER`; el rol `ADMIN` se asigna en la app al cargar la sesión si el email está en `ADMIN_EMAILS`. La zona horaria se envía a ROOK desde la app (con `after()`) al primer acceso/onboarding. | `ADMIN_EMAILS` vive en Vercel, no en la BD; llamar HTTP desde un trigger requeriría `pg_net` y expondría credenciales de ROOK en la BD. |
| 5 | 2026-12-04 | RLS: el usuario solo **lee** sus datos de salud (`raw_payloads`, `daily_metrics`, `health_events`); la escritura es exclusiva del servidor. `invites`, `incidents` y `audit_logs` no tienen políticas (denegado). Un trigger impide que un usuario cambie `role`, `rookUserId`, `email`, etc. vía PostgREST. | Minimizar superficie: la ingesta solo llega por webhooks firmados. |
| 6 | 2026-12-04 | Modelos añadidos: `Incident` (incidencias de ROOK para admin); campos `sourcePreferences`, `notificationPrefs`, `reminderCount`, `disabledAt` en `Profile`; `name`/`revokedAt` en `Invite`; estado `REJECTED` en `BiowDevice`. | Necesarios para 7.4, 7.5 y 10.6. |
| 7 | 2026-12-04 | next-intl **sin rutas por idioma** (cookie `NEXT_LOCALE` + `Accept-Language`). | URLs en español limpias (`/entrar`, `/registro`) y menos complejidad. |
| 8 | 2026-12-04 | API de invitaciones (`POST /api/v1/invites`) autenticada con `Authorization: Bearer <INVITES_API_KEY>`. | El prompt pide "API key" sin especificar. |
| 9 | 2026-12-04 | Los bucles decorativos infinitos (anillos, ondas, flotación, ECG) son **keyframes CSS** que se pausan fuera de pantalla (`data-play`). Motion (`LazyMotion` + `m`) se reserva para entradas, scroll y muelles. FAQ con `<details>` nativo; tooltips y toasts solo en la app. | Lighthouse móvil pasó de 59 a 94 en rendimiento (TBT 1,95 s → 0,1 s) sin perder el efecto. |
| 10 | 2026-12-04 | Textos legales como **plantilla** con datos del responsable entre corchetes (`lib/legal.ts`). | Los debe completar y revisar la asesoría legal de biow antes de producción. |
| 11 | 2026-12-04 | La web pública está en ES/EN. El interior de la app y el admin están en español (con la infraestructura de next-intl ya lista para traducir). | Alcance: la audiencia inicial es España. |
