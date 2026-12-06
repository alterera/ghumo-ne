if (process.env.VERCEL && !process.env.NEXT_PUBLIC_API_URL) {
  throw new Error(
    "NEXT_PUBLIC_API_URL is not set for this Vercel environment (Project → Settings → Environment Variables).",
  );
}

/** Base URL of the Ghumo Northeast API (no trailing slash). */
export const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000").replace(/\/$/, "");

/** Cache tags — must match backend/src/modules/revalidation/revalidation.service.ts. */
export const CacheTags = {
  trips: "trips",
  trip: (slug: string) => `trip:${slug}`,
  destinations: "destinations",
  testimonials: "testimonials",
} as const;
