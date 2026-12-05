/**
 * Seeds launch content and the first admin.
 *
 *   npm run db:seed            (development, via tsx)
 *   npm run db:seed:prod       (server, compiled: node dist/database/seed/seed.js)
 *
 * Safe to run more than once: existing destinations, trips and users are left untouched,
 * so edits made in the admin panel are never overwritten.
 *
 * Env:
 *   SEED_ADMIN_PHONE   10-digit mobile of the first admin (logs in with WhatsApp OTP)
 *   SEED_ADMIN_NAME    optional display name
 *   SEED_DEMO_CONTENT  "false" to skip destinations/trips/testimonials
 */
import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';
import { PrismaClient } from '../../generated/prisma/client.js';
import { destinations } from './data/destinations.js';
import { testimonials } from './data/testimonials.js';
import { trips } from './data/trips.js';

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter: new PrismaPg(pool) });

const DIFFICULTY = {
  Easy: 'EASY',
  Moderate: 'MODERATE',
  Challenging: 'CHALLENGING',
} as const;
const DAY_MS = 24 * 60 * 60 * 1000;

function todayUtcMidnight(): Date {
  const ist = new Date(Date.now() + 5.5 * 60 * 60 * 1000);
  return new Date(
    Date.UTC(ist.getUTCFullYear(), ist.getUTCMonth(), ist.getUTCDate()),
  );
}

async function seedAdmin() {
  const raw = process.env.SEED_ADMIN_PHONE?.replace(/\D/g, '');
  if (!raw) {
    console.log('• SEED_ADMIN_PHONE not set — skipping admin user');
    return;
  }
  const national =
    raw.length === 12 && raw.startsWith('91') ? raw.slice(2) : raw;
  if (!/^[6-9]\d{9}$/.test(national))
    throw new Error('SEED_ADMIN_PHONE must be a 10-digit Indian mobile');
  const phone = `91${national}`;
  await prisma.user.upsert({
    where: { phone },
    create: { phone, role: 'ADMIN', name: process.env.SEED_ADMIN_NAME || null },
    update: { role: 'ADMIN', isActive: true },
  });
  console.log(`• Admin ready: +${phone}`);
}

async function seedDestinations() {
  for (const [i, d] of destinations.entries()) {
    await prisma.destination.upsert({
      where: { slug: d.slug },
      update: {},
      create: {
        slug: d.slug,
        name: d.name,
        region: d.region,
        blurb: d.blurb,
        description: d.description,
        imageUrl: d.image,
        mapX: d.map.x,
        mapY: d.map.y,
        sortOrder: i,
      },
    });
  }
  console.log(`• Destinations: ${destinations.length}`);
}

async function seedTrips() {
  const today = todayUtcMidnight();
  const destinationIds = new Map(
    (
      await prisma.destination.findMany({ select: { id: true, slug: true } })
    ).map((d) => [d.slug, d.id]),
  );

  let created = 0;
  for (const t of trips) {
    if (
      await prisma.trip.findUnique({
        where: { slug: t.slug },
        select: { id: true },
      })
    )
      continue;

    await prisma.trip.create({
      data: {
        slug: t.slug,
        title: t.title,
        tagline: t.tagline,
        summary: t.summary,
        type: t.type === 'day' ? 'DAY' : 'MULTI_DAY',
        durationDays: t.days,
        durationNights: t.nights,
        difficulty: DIFFICULTY[t.difficulty],
        groupSize: t.groupSize,
        basePricePaise: t.price * 100,
        startPoint: t.startPoint,
        highlights: t.highlights,
        inclusions: t.inclusions,
        exclusions: t.exclusions,
        documents: t.documents ?? [],
        isFeatured: t.featured ?? false,
        status: 'PUBLISHED',
        publishedAt: new Date(),
        destinations: {
          create: t.destinationSlugs.map((slug, sortOrder) => {
            const destinationId = destinationIds.get(slug);
            if (!destinationId)
              throw new Error(`Trip ${t.slug}: unknown destination ${slug}`);
            return { destinationId, sortOrder };
          }),
        },
        itinerary: {
          create: t.itinerary.map((d) => ({
            dayNumber: d.day,
            title: d.title,
            description: d.description,
            meals: d.meals,
            stay: d.stay,
          })),
        },
        images: {
          create: t.gallery.map((g, sortOrder) => ({
            url: g.src,
            alt: g.alt,
            sortOrder,
          })),
        },
        faqs: {
          create: t.faqs.map((f, sortOrder) => ({
            question: f.q,
            answer: f.a,
            sortOrder,
          })),
        },
        departures: {
          create: t.departures
            .map((d) => ({ ...d, start: new Date(`${d.date}T00:00:00.000Z`) }))
            .filter((d) => d.start > today)
            .map((d) => ({
              startDate: d.start,
              endDate: new Date(d.start.getTime() + (t.days - 1) * DAY_MS),
              seatsTotal: d.seatsTotal,
              pricePaise: d.price ? d.price * 100 : null,
            })),
        },
      },
    });
    created++;
  }
  console.log(
    `• Trips: ${created} created, ${trips.length - created} already present`,
  );
}

async function seedTestimonials() {
  if ((await prisma.testimonial.count()) > 0) {
    console.log('• Testimonials already present');
    return;
  }
  await prisma.testimonial.createMany({
    data: testimonials.map((t, sortOrder) => ({
      authorName: t.name,
      authorLocation: t.from,
      tripTitle: t.trip,
      quote: t.quote,
      sortOrder,
    })),
  });
  console.log(`• Testimonials: ${testimonials.length}`);
}

async function main() {
  await seedAdmin();
  if (process.env.SEED_DEMO_CONTENT !== 'false') {
    await seedDestinations();
    await seedTrips();
    await seedTestimonials();
  }
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
