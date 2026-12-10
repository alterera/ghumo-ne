# Ghumo Northeast — website

Next.js 16 (App Router, Cache Components), Tailwind 4, Motion. Deployed on Vercel at
https://www.ghumone.com. All data comes from the API at `NEXT_PUBLIC_API_URL`.

## Run

```bash
cp .env.example .env.local   # point NEXT_PUBLIC_API_URL at a running API
npm install
npm run dev                  # http://localhost:3000
```

`npm run build` prerenders trip and destination pages, so the API must be reachable while building.

## Where things live

| Path | Purpose |
|---|---|
| `lib/trips.ts` | Public catalogue data (cached with tags, refreshed by the API) |
| `lib/api/` | API client, response types, mappers, cache tags |
| `lib/auth.ts`, `lib/session-cookies.ts` | WhatsApp OTP login, httpOnly token cookies |
| `proxy.ts` | Refreshes sessions, guards `/account` and `/admin`, records `utm_*` attribution |
| `lib/admin.ts`, `app/admin/` | Admin panel (staff/admin roles only) |
| `app/actions/` | Server Actions: auth, bookings, enquiries, admin |
| `app/api/revalidate/route.ts` | Called by the API to refresh cached pages |
| `lib/seo.ts`, `app/sitemap.ts`, `app/robots.ts` | Metadata, sitemap, robots (previews are noindex) |
| `components/motion/*` | The only files importing `motion`; all honour `prefers-reduced-motion` |
| `components/ui/Photo.tsx` | Renders uploaded images, or `tone:*` placeholder scenes when a trip has no photos |

Conventions: see [`../CONTRIBUTING.md`](../CONTRIBUTING.md).

## UI components

- `components/ui/*` — the public site's own primitives (Button, Field, Photo).
- `components/shadcn/*` — [shadcn/ui](https://ui.shadcn.com) components used by the admin panel, themed with the
  brand tokens in `app/globals.css`. Add more with `npx shadcn@latest add <name>` (`components.json` points the
  CLI here; it must not write to `components/ui`, which would clash with `Button.tsx` on Windows).
- Media is served from Cloudflare R2 (`NEXT_PUBLIC_ASSETS_URL`); reference our own files with `assetUrl()`.
