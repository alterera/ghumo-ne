# Ghumo Northeast — notes for AI assistants

Read and follow [CONTRIBUTING.md](CONTRIBUTING.md); it is the source of truth for conventions.

- Monorepo: `frontend/` (Next.js 16 — read `frontend/AGENTS.md` and the bundled docs before using
  unfamiliar Next APIs) and `backend/` (NestJS 12 + Prisma 7, ESM, `.js` import suffixes).
- `backend/.env` may point at a shared database: never run `prisma migrate dev`, `db push`,
  `migrate reset` or seeds against it. Use a local database for development and tests.
- Money is integer paise; travel dates are India calendar dates (`todayInIndia()`).
- Seats change only through `BookingsService` (conditional UPDATE). Do not bypass it.
- Before finishing backend work run: `npm run format && npm run lint && npm run typecheck && npm test && npm run build`.
- Before finishing frontend work run: `npm run lint && npx tsc --noEmit`.
