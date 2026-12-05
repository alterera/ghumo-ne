# Ghumo Northeast

Small-group trips across Northeast India and Bhutan — website, booking system and admin panel.

| | Stack | URL | Deploys |
|---|---|---|---|
| [`frontend/`](frontend) | Next.js 16, React 19, Tailwind 4 | https://www.ghumone.com | Vercel, on push to `main` |
| [`backend/`](backend) | NestJS 12, Prisma 7, PostgreSQL | https://api.ghumone.com | GitHub Actions → PM2, on push to `main` |

## Start here

- [Architecture & booking flow](docs/architecture.md)
- [Deployment & server setup](docs/deployment.md)
- [Engineering rules](CONTRIBUTING.md) — read before your first pull request

## Run locally

```bash
# 1. API (needs PostgreSQL 15+)
cd backend
cp .env.example .env            # set DATABASE_URL + secrets
npm install
npm run prisma:migrate
SEED_ADMIN_PHONE=98XXXXXXXX npm run db:seed
npm run start:dev               # http://localhost:4000/docs

# 2. Website
cd ../frontend
cp .env.example .env.local
npm install
npm run dev                     # http://localhost:3000
```

With `WHATSAPP_ENABLED=false`, login codes are printed in the API terminal.
