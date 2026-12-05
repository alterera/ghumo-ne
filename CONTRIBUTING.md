# Engineering rules

These rules apply to everyone who changes this repository, including AI assistants.
A pull request that breaks one of them is not merged.

## 1. Repository and branches

```
ghumo-ne/
├── frontend/   Next.js site — ghumone.com (Vercel)
├── backend/    NestJS API — api.ghumone.com (our server, PM2)
├── docs/       architecture, deployment
└── .github/    CI/CD
```

- `main` is production. **Every push to `main` that touches `backend/` deploys the API**;
  Vercel deploys the frontend from `main`. Never push unfinished work to `main`.
- Run the backend checks locally before pushing — the deploy workflow builds but does not lint or test.
- Branch names: `feat/<short-name>`, `fix/<short-name>`, `chore/<short-name>`, `docs/<short-name>`.
- Keep pull requests small and about one thing. Squash-merge.

## 2. Commits — Conventional Commits

```
<type>(<scope>): <summary in imperative mood, ≤ 72 chars>

feat(bookings): hold seats for 48 hours on new bookings
fix(web): show sold-out departures as disabled
chore(api): bump prisma to 7.10.1
```

Types: `feat`, `fix`, `refactor`, `perf`, `test`, `docs`, `chore`, `ci`. Scopes: `api`, `web`,
or a module name (`auth`, `trips`, `bookings`, `payments`, `admin`, `seo`).

## 3. Before you open a pull request

| | Backend (`cd backend`) | Frontend (`cd frontend`) |
|---|---|---|
| Format | `npm run format` | — |
| Lint | `npm run lint` | `npm run lint` |
| Types | `npm run typecheck` | `npx tsc --noEmit` |
| Tests | `npm test` | — |
| Build | `npm run build` | `npm run build` (needs the API running) |

The deploy workflow only builds; these checks are your responsibility before pushing to `main`.

## 4. Secrets and personal data

- Never commit `.env` files, keys, tokens or database dumps. Only `.env.example` files with placeholders.
- Production secrets live in `/var/www/ghumo-northeast/api/shared/.env` (server), GitHub
  Actions secrets (deploy) and Vercel environment variables (frontend).
- Customer phone numbers, names and booking details are personal data: never log them at `info`
  level, never paste them into issues, chats or AI prompts, never copy production data to laptops.
- Every new environment variable must be added to `backend/src/config/env.validation.ts`
  **and** the relevant `.env.example` in the same pull request.

## 5. Database

- All schema changes go through Prisma migrations: edit `prisma/schema.prisma`, then
  `npm run prisma:migrate -- --name <what_changed>` against a **local** database. Commit the migration.
- **Never** run `prisma migrate dev`, `db push` or `migrate reset` against production.
- Never edit a migration that has been merged to `main`. Write a new one.
- Migrations must work with the previous release still running (the deploy rolls back code, not data):
  add first, backfill, switch the code, and drop old columns in a later release.
- Money is integer paise (`*Paise` fields). Never use floats for money.
- Dates of travel are `@db.Date` in India time (`todayInIndia()`), instants are `timestamptz`.

## 6. Backend (NestJS) conventions

- One folder per feature in `src/modules/<feature>`: `*.module.ts`, `*.controller.ts`,
  `*.service.ts`, `dto/`, `*.mapper.ts`, `*.spec.ts`.
- Controllers stay thin: validate (DTO + class-validator), call a service, return `{ data }`.
- Every route is private by default. Mark public routes with `@Public()` and admin routes with
  `@Roles('ADMIN', 'STAFF')`. Admin routes live under `/v1/admin/...`.
- Never return Prisma models directly. Map them to a view (`toTripView`, `toBookingView`, …).
- Business rules (seat counts, booking status changes, payments) live in services and are
  covered by unit tests. Seat changes go only through `BookingsService`.
- Throw Nest HTTP exceptions with a message a customer can understand. Never leak SQL or stack traces.
- Write user-facing text in plain English; India-specific formats (₹, +91, DD MMM YYYY).

## 7. Frontend (Next.js) conventions

- This Next.js version differs from older ones. Read `frontend/node_modules/next/dist/docs/`
  before using an API you have not used here before (see `frontend/AGENTS.md`).
- Data access goes through `lib/` (`lib/trips.ts`, `lib/bookings.ts`, `lib/admin.ts`).
  Components never call `fetch` on the API directly.
- Public catalogue data uses `"use cache"` + `cacheTag` and is refreshed by the API through
  `/api/revalidate`. Tags are defined in `lib/api/config.ts` and must match the backend.
- Mutations are Server Actions in `app/actions/*`. Tokens stay in httpOnly cookies and never
  reach client components.
- Every page sets metadata (`buildMetadata`). Public pages get structured data (JSON-LD).
  Private pages (`/account`, `/admin`, `/login`) are `noindex`.
- Accessibility: every input has a label, every image has meaningful `alt`, keyboard works everywhere.

## 8. API design

- Versioned URLs: `https://api.ghumone.com/v1/...`. Breaking changes need a new version.
- Responses: `{ data }`, lists `{ data, meta }`. Errors:
  `{ statusCode, error, message, requestId, timestamp, path }`.
- Swagger (`/docs`) must stay accurate: decorate new DTOs with `@ApiProperty`.

## 9. Releases and incidents

- Deploys are automatic; watch the **Deploy API** workflow after pushing.
- If production breaks: revert the commit on `main` (this redeploys), or roll back manually
  (see `docs/deployment.md`). Then write down what happened in the pull request that fixes it.
