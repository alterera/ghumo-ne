# Architecture

## Business flow

Ghumo Northeast sells seats on small-group trips. Ads on Instagram/Facebook link to a trip page
(with `utm_*` tags). The site lets the visitor book in a few steps; WhatsApp stays the main
conversation channel.

```
Ad (utm_source=instagram&utm_campaign=…)
 └─► Trip page  ghumone.com/trips/<slug>         (static, SEO, live seat counts)
      └─► /book  pick date → travellers → name + WhatsApp number
           └─► WhatsApp OTP (verifies number, signs in — no password)
                └─► Booking PENDING, seats held 48 h, reference GNE-XXXXXX
                     └─► Customer pays (UPI/bank) after chatting on WhatsApp
                          └─► Team records payment in /admin → CONFIRMED
                               └─► Trip ends → COMPLETED (automatic, 02:00 IST)
```

Unpaid holds expire automatically and the seats go back on sale.

## System

```
Browser ──► Vercel (Next.js 16, frontend/)
              │  Server Components / Server Actions, httpOnly session cookies
              ▼
           api.ghumone.com ── Nginx (TLS) ──► NestJS (PM2, :4000)
                                                                     │
           assets.ghumone.com ◄── Cloudflare R2 (bucket ghumo-ne) ◄──┤ (image uploads)
                                       PostgreSQL ◄─── Prisma 7 ─────┤
                                       api.alterera.net ◄── WhatsApp ┤ (OTP, notifications)
                                       ghumone.com/api/revalidate ◄──┘ (cache refresh)
```

- **Auth:** WhatsApp OTP → short-lived JWT access token (15 min) + rotating refresh token (30 days,
  stored hashed, reuse revokes all sessions). Next.js keeps both in httpOnly cookies; `proxy.ts`
  refreshes them before pages render. Roles: `CUSTOMER`, `STAFF`, `ADMIN`.
- **Caching:** trip/destination/testimonial data is cached by Next.js with tags. The API calls
  `/api/revalidate` whenever content or seat counts change; a 15-minute revalidate is the safety net.
- **Seat safety:** a booking reserves seats with one conditional `UPDATE … WHERE seats_booked + n <= seats_total`
  inside a transaction, plus a database CHECK constraint. Overbooking is impossible even under load.

## Data model (summary)

| Table | Purpose |
|---|---|
| `users` | Customers and staff, identified by WhatsApp number (E.164 digits) |
| `otp_challenges`, `refresh_tokens` | Login codes (hashed) and sessions (hashed) |
| `destinations`, `trips`, `trip_*` | Catalogue: itinerary days, images, FAQs, destinations |
| `departures` | Dated runs of a trip with capacity, seats booked and optional price override |
| `bookings`, `booking_travellers` | Reservations, status, amounts (paise), UTM attribution |
| `payments` | Manual payments today; gateway payments later (provider ids, raw payload) |
| `enquiries`, `testimonials` | Contact form and social proof |

## Roadmap

| Phase | Scope |
|---|---|
| **1 — now** | Live catalogue, booking with seat holds, WhatsApp OTP login, customer bookings page, admin (dashboard, trips, bookings, payments), SEO, CI/CD |
| **2** | WhatsApp booking notifications (received / confirmed / reminders / balance due) — hooks are in `NotificationsService`, enable by setting the template env vars; trip & departure editing in admin; enquiries & testimonials admin screens; PDF vouchers |
| **3** | Online payments (Razorpay or Cashfree) implementing `PaymentGateway`; discount codes; reviews; waitlist for full departures; per-campaign analytics |
