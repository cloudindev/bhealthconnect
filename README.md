# biow Health Connect

SaaS de biow.es para conectar wearables (vía [ROOK](https://tryrook.io)) y vincular el regenerador biow a una cuenta, con dashboard de evolución y panel de administración.

- **Stack:** Next.js 15 (App Router) · TypeScript estricto · Supabase (Postgres UE, Auth, Storage) · Prisma · Tailwind v4 · Motion · Recharts · Resend + React Email · next-intl · Vitest + Playwright.
- **Puesta en marcha:** ver [`docs/setup.md`](docs/setup.md).
- **ROOK:** ver [`docs/rook-portal.md`](docs/rook-portal.md).
- **Decisiones:** ver [`docs/decisions.md`](docs/decisions.md).
- **Cumplimiento (RGPD):** ver [`docs/compliance.md`](docs/compliance.md).
- **Checklist final:** ver [`docs/checklist.md`](docs/checklist.md).

```bash
pnpm install
cp .env.example .env.local   # y rellena los valores (nunca los subas al repo)
pnpm db:migrate               # aplica migraciones (incluye RLS, triggers y storage)
pnpm dev
```

Scripts útiles:

| Script | Qué hace |
| --- | --- |
| `pnpm lint` · `pnpm typecheck` | ESLint y TypeScript |
| `pnpm test` | Tests unitarios y de integración (estos usan la BD de `.env.local`; se saltan si no hay) |
| `pnpm test:e2e` | Playwright contra `NEXT_PUBLIC_APP_URL` (o `E2E_START=1` para arrancar el servidor) |
| `pnpm db:seed [--email] [--password] [--days 90] [--reset]` | Cuenta demo con 90 días de Oura, Garmin y Withings y un biow verificado |
| `pnpm email:supabase` | Renderiza las plantillas de email de Supabase Auth a `supabase/templates/` |
| `pnpm rook:simulate [--user] [--source] [--days] [--bad]` | Envía webhooks de ROOK (firmados si hay `ROOK_WEBHOOK_SIGNING_KEY`): datos, duplicado, versión mayor y notificación |
| `pnpm reprocess --user <id\|email> [--from YYYY-MM-DD]` | Regenera las tablas normalizadas desde `RawPayload` |
| `pnpm rook:check` | Comprueba las credenciales de ROOK contra el entorno configurado |
| `pnpm rook:smoke` | Prueba real de la API de ROOK (solo sandbox) con un usuario desechable |
