# Ghumo Northeast

Story-driven travel website for Ghumo Northeast (Next.js 16, App Router, Tailwind 4, Motion). Frontend phase: all data is mocked behind a swappable data layer.

## Run

```bash
npm install
npm run dev     # http://localhost:3000
npm run build && npm start
```

## Where things live

- `lib/trips.ts`: the data-access layer (the swap-point for the real API). `lib/data/*` is seed data.
- `lib/types.ts`: zod schemas, the single source of truth for trips and bookings.
- `lib/auth.ts` + `app/actions/auth.ts`: mock WhatsApp OTP (demo code `123456`). Replace `sendOtp/verifyOtp` with the provider and use a signed session before launch.
- `proxy.ts`: optimistic cookie check for `/account` and `/admin`. Admin currently allows any logged-in user.
- `components/motion/*`: the only files importing `motion`; all honour `prefers-reduced-motion`.
- `components/ui/Photo.tsx`: renders `tone:*` placeholder scenes. Use real image paths (e.g. `/images/x.jpg`) in the data and they render through `next/image`.
- `/admin/trips/new`: trip creation form (validates, previews JSON, does not persist yet).

## Placeholders to replace before launch

Photography, trip content and prices, site stats (`WhyUs`), testimonials, about copy, privacy and terms text, contact details and WhatsApp number (`lib/seo.ts`), and `NEXT_PUBLIC_SITE_URL`.
