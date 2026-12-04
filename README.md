# biow Health Connect

SaaS de biow.es para conectar wearables (vía [ROOK](https://tryrook.io)) y vincular el regenerador biow a una cuenta, con dashboard de evolución y panel de administración.

- **Stack:** Next.js 15 (App Router) · TypeScript estricto · Supabase (Postgres UE, Auth, Storage) · Prisma · Tailwind v4 · Motion · Recharts · Resend + React Email · next-intl · Vitest + Playwright.
- **Puesta en marcha:** ver [`docs/setup.md`](docs/setup.md).
- **ROOK:** ver [`docs/rook-portal.md`](docs/rook-portal.md).
- **Decisiones:** ver [`docs/decisions.md`](docs/decisions.md).
- **Cumplimiento (RGPD):** ver [`docs/compliance.md`](docs/compliance.md).

```bash
pnpm install
cp .env.example .env.local   # y rellena los valores (nunca los subas al repo)
pnpm db:migrate               # aplica migraciones (incluye RLS, triggers y storage)
pnpm dev
```

Scripts útiles: `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm test:e2e`, `pnpm rook:simulate`, `pnpm reprocess --user <id> --from <YYYY-MM-DD>`.
