# ghumone-api

REST API for **Ghumo Northeast** — trips, departures, bookings, WhatsApp OTP login and the admin panel.
Production: `https://api.ghumone.com` · Docs (Swagger): `https://api.ghumone.com/docs`

**Stack:** NestJS 12 (ESM) · PostgreSQL 15+ · Prisma 7 (`@prisma/adapter-pg`) · PM2 · Nginx

## Local development

```bash
cp .env.example .env          # then fill in DATABASE_URL and the secrets
npm install
npm run prisma:migrate        # creates/updates your LOCAL database
npm run db:seed               # launch content + admin (set SEED_ADMIN_PHONE)
npm run start:dev             # http://localhost:4000  ·  docs at /docs
```

> Use a local or dedicated development database. Never point `prisma migrate dev` at production —
> it can reset the database.

With `WHATSAPP_ENABLED=false` the login code is printed in the API log instead of being sent.

## Scripts

| Script | What it does |
|---|---|
| `start:dev` | Watch mode |
| `build` | `prisma generate` + compile to `dist/` |
| `lint` / `format` / `typecheck` / `test` | Quality gates (all run in CI) |
| `prisma:migrate` | Create a migration from schema changes (dev only) |
| `prisma:migrate:deploy` | Apply pending migrations (CI / server) |
| `db:seed` / `db:seed:prod` | Seed via tsx / via the compiled `dist` build on the server |

## Project layout

```
prisma/
  schema.prisma            data model (snake_case tables, money in paise)
  migrations/              committed SQL migrations — never edit an applied one
src/
  main.ts                  bootstrap: helmet, CORS, versioning (/v1), validation, Swagger
  app.module.ts            global guards: throttle → JWT → roles; global error filter
  config/                  env validation (Joi) — every env var is declared here
  common/                  decorators, guards, filter, pagination, utils
  database/                PrismaService, seed script + launch content
  modules/
    auth/                  WhatsApp OTP, JWT access tokens, rotating refresh tokens
    users/                 /users/me
    destinations/ trips/   public catalogue + admin CRUD, departures
    bookings/              seat holds, status rules, expiry/completion jobs
    payments/              manual payments now; gateway interface for Razorpay/Cashfree
    enquiries/ testimonials/ uploads/ dashboard/
    notifications/         WhatsApp via Alterera messaging API
    revalidation/          tells the Next.js frontend to refresh cached pages
deploy/                    PM2 config, release script, Nginx site
```

## API overview

All endpoints are under `/v1` except `/health` and `/health/ready`.
Responses: `{ data }` or `{ data, meta }` for lists. Errors: `{ statusCode, error, message, requestId, timestamp, path }`.

| Area | Endpoints |
|---|---|
| Auth | `POST /auth/otp/request` · `POST /auth/otp/verify` · `POST /auth/refresh` · `POST /auth/logout` |
| Catalogue | `GET /destinations[/:slug]` · `GET /trips[/:slug]` · `GET /departures/upcoming` · `GET /testimonials` · `POST /enquiries` |
| Customer | `GET/PATCH /users/me` · `POST /bookings` · `GET /bookings[/:reference]` · `POST /bookings/:reference/cancel` |
| Admin | `/admin/dashboard/summary` · `/admin/trips` · `/admin/departures/:id` · `/admin/destinations` · `/admin/bookings` · `/admin/bookings/:id/payments` · `/admin/enquiries` · `/admin/testimonials` · `/admin/uploads/images` · `/admin/users` · `/admin/subscribers` |

## Booking rules

- `POST /bookings` reserves seats atomically (`seats_booked + n <= seats_total` in one UPDATE) — overbooking is impossible.
- New website bookings are `PENDING` and hold seats for `BOOKING_HOLD_HOURS` (default 48h).
  Unpaid holds expire automatically every 10 minutes and the seats go back on sale.
- Recording a payment in admin confirms the booking. Statuses:
  `PENDING → CONFIRMED → COMPLETED`, `PENDING/CONFIRMED → CANCELLED`, `PENDING → EXPIRED`.

## Deployment

Push to `main` (changes under `backend/`) → GitHub Actions builds and deploys straight into
`/var/www/ghumo-ne/api` (PM2 reload + health check). Media is stored in Cloudflare R2.
Server setup and secrets: [`../docs/deployment.md`](../docs/deployment.md).
