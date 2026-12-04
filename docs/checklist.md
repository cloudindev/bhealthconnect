# Checklist final

Estado a 4 de diciembre de 2026. «Verificado» significa que lo cubre un test automático o una comprobación real.
«Manual» significa que lo tiene que hacer una persona con acceso a la cuenta correspondiente.

## Criterios de aceptación por fase

| Fase | Criterio | Estado | Evidencia |
| --- | --- | --- | --- |
| 1 | Migraciones aplicadas, ningún secreto en el repo | Verificado | `prisma migrate deploy`; búsqueda de secretos antes de cada commit |
| 1 | Preview de Vercel en verde | **Manual** | Conectar el repo en Vercel y añadir las variables (`docs/setup.md` §3 y §5) |
| 2 | Animaciones con versión `prefers-reduced-motion` | Verificado | `/_design` (solo dev) |
| 3 | Lighthouse ≥ 90 en la landing y responsive de 360 a 1440 px | Verificado | 94, 100, 100 y 100 (decisión 38) |
| 4 | Registro, verificación, login, recuperación y onboarding | Verificado | `tests/e2e/auth-onboarding.spec.ts` |
| 5 | Firma con el vector oficial; `ROOK_MOCK=true` | Verificado | `tests/unit/rook-signature.test.ts`, `rook-http.test.ts`, `rook-client.test.ts` |
| 6 | 3 wearables en una cuenta e invitación por email de extremo a extremo | Verificado | `tests/e2e/connections.spec.ts` |
| 7 | Alta, edición, baja y prueba del biow, verificación por admin | Verificado | `tests/e2e/biow.spec.ts` |
| 8 | Repetido sin duplicar, versión mayor actualiza, firma inválida → 401 registrado | Verificado | `tests/integration/webhooks.test.ts` |
| 9 | 90 días de varios wearables, selector de fuente | Verificado | `tests/e2e/dashboard.spec.ts` |
| 10 | Eliminar cuenta revoca en ROOK y borra datos y archivos | Verificado | `tests/integration/account-delete.test.ts`, `tests/e2e/admin-privacy.spec.ts` |
| 11 | Prueba real con un wearable en sandbox | Parcial | API real de sandbox: 11 de 11 (`pnpm rook:smoke`, decisión 36). La autorización con un reloj de verdad necesita una URL pública: **manual** tras el deploy |
| 11 | Funciona de extremo a extremo en Vercel | **Manual** | `docs/setup.md` §7 |

## Antes de abrir a usuarios

- [ ] Vercel: proyecto conectado, variables de Production y Preview, dominio y `NEXT_PUBLIC_APP_URL` final.
- [ ] Supabase:
  - [ ] Site URL y Redirect URLs.
  - [ ] SMTP de Resend.
  - [ ] Plantillas de `supabase/templates/`.
  - [ ] *Confirm email* activado.
- [ ] Resend: dominio `biow.es` verificado (SPF, DKIM y DMARC).
- [ ] ROOK:
  - [ ] Webhooks y signing key (`docs/rook-portal.md`).
  - [ ] Add-on de la ROOK App.
  - [ ] Producción y DPA.
- [ ] Prueba real: conectar un wearable propio, recibir el webhook con la firma válida y ver los datos en el panel.
- [ ] Prueba de la ROOK App (QR) con Apple Health o Health Connect.
- [ ] Lighthouse del panel sobre el deploy de Vercel.
- [ ] `lib/legal.ts` y textos legales revisados por asesoría. Pendientes de `docs/compliance.md` (DPA, EIPD, DPO, plazos de conservación).
- [ ] **Rotar todas las credenciales compartidas durante el desarrollo:**
  - token de GitHub;
  - claves de Supabase y contraseña de la BD;
  - secret key de ROOK;
  - API key de Resend.
- [ ] `ROOK_MOCK=false` y `ROOK_ENV=production` en Production. Revisar que `ADMIN_EMAILS` es correcto.
- [ ] Upstash (UE) configurado para el rate limit compartido (recomendado).
