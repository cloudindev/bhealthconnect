# Configuración de ROOK

Qué hay que dar de alta en el portal de ROOK para cada entorno, y cómo pasar de sandbox a producción.
`<APP>` es el valor de `NEXT_PUBLIC_APP_URL` del entorno (por ejemplo `https://connect.biow.es`). Tiene que ser público y con HTTPS.

| | Sandbox | Producción |
| --- | --- | --- |
| API | `https://api.rook-connect.review` | `https://api.rook-connect.com` |
| `ROOK_ENV` | `sandbox` | `production` |
| Credenciales | `ROOK_CLIENT_UUID` y `ROOK_SECRET_KEY` de sandbox | Las de producción (distintas) |

La app usa Basic Auth (`client_uuid:secret_key`) en todas las llamadas. A ROOK solo se envía el `rookUserId` (un UUID aleatorio por cuenta): nunca email, nombre ni otros datos personales.

## 1. Webhooks

En el portal → **Webhooks**:

| Campo | Valor |
| --- | --- |
| Data webhook | `<APP>/api/webhooks/rook/data` |
| Notification webhook (v2) | `<APP>/api/webhooks/rook/notifications` |
| Signing key | Genérala en el portal y cópiala a `ROOK_WEBHOOK_SIGNING_KEY` en Vercel |

Cómo se verifica cada webhook:

- **Firma.** Cabecera `X-ROOK-HASH`: HMAC-SHA256 en hex con la signing key.
  - En datos, el mensaje firmado es `client_uuid + user_id + metadata.datetime_string`.
  - En notificaciones es `client_uuid + user_id + action_datetime` (concatenados sin separador).
- **Remitente.** El `client_uuid` del cuerpo tiene que coincidir con `ROOK_CLIENT_UUID`.
- **Tamaño.** Como mucho 16 MB por petición. Hay rate limit por IP.
- **Sin signing key.**
  - En sandbox se aceptan sin verificar y se registra un aviso.
  - En producción se rechazan todos con 401. **Configura la clave antes de activar producción.**

Las URLs exactas del entorno aparecen en Admin → Integración, junto con el estado de la firma y los últimos webhooks recibidos (solo metadatos).

Si ROOK reintenta y nuestro endpoint respondió 4xx/5xx, el cron `/api/cron/resend` (04:00 UTC) pide a ROOK el reenvío de las notificaciones rechazadas de las últimas 48 h.

## 2. redirect_url (autorización de wearables)

- La app pide la URL de autorización con `redirect_url=<APP>/connect/callback`.
- ROOK añade `/client_uuid/<uuid>/user_id/<id>`. La página de destino es `app/connect/callback/client_uuid/[clientUuid]/user_id/[userId]`, que consulta el estado real a ROOK antes de marcar la conexión.
- Si el portal pide registrar dominios o URLs de redirección permitidas, añade `<APP>`.
- `authorization_url` se abre siempre en el navegador del sistema (enlace normal), nunca en un WebView embebido: Google (Fitbit) y otros fabricantes bloquean el login dentro de WebViews.

Fuentes por API probadas en sandbox (devuelven `authorization_url`): Garmin, Oura, Polar, Fitbit (vía Google), Withings y Google Health (OAuth de `accounts.google.com`, comprobado el 4 de diciembre de 2026). En producción, confirma con ROOK que Google Health está habilitada para tu cuenta.

### Whoop y Dexcom

Requieren que ROOK habilite la fuente en tu cuenta (y, en el caso de Dexcom, aprobación del fabricante). Mientras tanto quedan ocultas. Cuando ROOK confirme, activa `FEATURE_WHOOP=true` o `FEATURE_DEXCOM=true` en Vercel.

## 3. ROOK App (Apple Health y Health Connect)

Apple Health y Health Connect no tienen API en la nube: los datos los envía la app móvil de ROOK desde el teléfono del usuario.

1. Contrata o activa el **add-on de la ROOK App** en tu cuenta de ROOK (sandbox y producción).
2. La app llama a `POST /api/v1/extraction_app/binding/` con el `rookUserId` y este `metadata`:
   - `client_name: "biow"`;
   - `tyc_url: <APP>/legal/privacidad`;
   - `support_url: <APP>/soporte`.

   Devuelve un QR y un *universal link* que el usuario abre en el móvil.
3. **Las URLs del `metadata` tienen que ser públicas.** El cortafuegos de ROOK responde 403 si son `localhost`. Probado: con `<APP>` público, el binding funciona en sandbox.
4. Los datos de la ROOK App llegan por los mismos webhooks. Revocar Apple Health o Health Connect usa el mismo endpoint `revoke_auth`.

## 4. Revocación y borrado

- *Desconectar* un wearable llama a `POST /api/v1/user_id/<id>/data_sources/revoke_auth`. Si ROOK responde 422 («permissions have been revoked or user does not exist»), la app lo trata como ya revocado.
- *Eliminar cuenta* revoca todas las fuentes. **TODO(ROOK):** la API no ofrece borrado de usuario. Si alguna revocación falla, se abre la incidencia `account_deleted_rook_pending` con el `user_id`, para pedir a ROOK el borrado por soporte. Confirma con ROOK, en el DPA, el plazo de supresión de los datos que conservan.

## 5. Pasar de sandbox a producción

1. Pide a ROOK el acceso a producción y firma el DPA (ver [`compliance.md`](compliance.md)).
2. En el portal de **producción**: webhooks (sección 1) con el dominio final, signing key nueva, URLs de redirección y add-on de la ROOK App.
3. En Vercel (Production):
   - `ROOK_ENV=production`;
   - `ROOK_CLIENT_UUID`, `ROOK_SECRET_KEY` y `ROOK_WEBHOOK_SIGNING_KEY` de producción;
   - `ROOK_MOCK=false`.

   Redeploy.
4. Comprueba las credenciales con `pnpm rook:check` desde una shell que tenga las variables de producción (sin guardarlas en disco).
5. Prueba real con un wearable propio (ver el paso 5 de la sección 7 de [`setup.md`](setup.md)). En Admin → Integración, el webhook tiene que aparecer con la firma *válida*.
6. Los usuarios y autorizaciones de sandbox no existen en producción, pero la base de datos los seguiría mostrando como conectados. Abre producción con una base de datos limpia, o borra antes las cuentas de prueba (Admin → Usuarios → Eliminar).

## 6. Comprobaciones

```bash
pnpm rook:check    # 200 = credenciales válidas
pnpm rook:smoke    # recorre la API real con un usuario desechable (solo sandbox)
# Para probar también el binding desde local, sobrescribe la URL pública:
pnpm exec dotenv run -q -f .env.local -- env NEXT_PUBLIC_APP_URL=https://biow.es \
  pnpm exec tsx --tsconfig scripts/tsconfig.json scripts/rook-smoke.ts
```

Resultado en sandbox (4 de diciembre de 2026): 11 de 11 comprobaciones correctas:
- fuentes autorizadas;
- zona horaria;
- authorizer de Garmin, Oura, Polar, Fitbit y Withings;
- binding de la ROOK App;
- resumen y eventos (204 sin datos);
- revocación.
