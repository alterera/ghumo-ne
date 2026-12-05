import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { API_URL, CacheTags } from "./api/config";
import { toDestination, toTestimonial, toTrip } from "./api/mappers";
import type { ApiDeparture, ApiDestination, ApiTestimonial, ApiTrip } from "./api/types";
import type { Trip } from "./types";

// Public catalogue data. Cached by Next.js and refreshed:
//  - immediately, when the API calls /api/revalidate after an admin change or a booking
//  - at the latest every 15 minutes, as a safety net

export type TripFilters = {
  type?: "day" | "multi";
  destination?: string;
  difficulty?: string;
  month?: string; // yyyy-mm
};

const CATALOGUE_LIFE = { stale: 300, revalidate: 900, expire: 86_400 };

async function get<T>(path: string): Promise<T | null> {
  const res = await fetch(`${API_URL}/v1${path}`, {
    headers: { accept: "application/json" },
    signal: AbortSignal.timeout(10_000),
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`API ${res.status} for ${path}`);
  return ((await res.json()) as { data: T }).data;
}

export async function getTrips(filters: TripFilters = {}): Promise<Trip[]> {
  "use cache";
  cacheTag(CacheTags.trips);
  cacheLife(CATALOGUE_LIFE);

  const qs = new URLSearchParams();
  if (filters.type) qs.set("type", filters.type === "day" ? "DAY" : "MULTI_DAY");
  if (filters.destination) qs.set("destination", filters.destination);
  if (filters.difficulty) qs.set("difficulty", filters.difficulty.toUpperCase());
  if (filters.month) qs.set("month", filters.month);
  const query = qs.toString();

  const trips = await get<ApiTrip[]>(`/trips${query ? `?${query}` : ""}`);
  return (trips ?? []).map(toTrip);
}

export async function getFeaturedTrips(): Promise<Trip[]> {
  "use cache";
  cacheTag(CacheTags.trips);
  cacheLife(CATALOGUE_LIFE);
  const trips = await get<ApiTrip[]>("/trips?featured=true");
  return (trips ?? []).map(toTrip);
}

export async function getTripBySlug(slug: string): Promise<Trip | undefined> {
  "use cache";
  cacheTag(CacheTags.trips, CacheTags.trip(slug));
  cacheLife(CATALOGUE_LIFE);
  const trip = await get<ApiTrip>(`/trips/${encodeURIComponent(slug)}`);
  return trip ? toTrip(trip) : undefined;
}

export async function getTripSlugs(): Promise<string[]> {
  return (await getTrips()).map((t) => t.slug);
}

export async function getDestinations() {
  "use cache";
  cacheTag(CacheTags.destinations);
  cacheLife(CATALOGUE_LIFE);
  const destinations = await get<ApiDestination[]>("/destinations");
  return (destinations ?? []).map(toDestination);
}

export async function getDestinationBySlug(slug: string) {
  "use cache";
  cacheTag(CacheTags.destinations);
  cacheLife(CATALOGUE_LIFE);
  const destination = await get<ApiDestination>(`/destinations/${encodeURIComponent(slug)}`);
  return destination ? toDestination(destination) : undefined;
}

export async function getTestimonials() {
  "use cache";
  cacheTag(CacheTags.testimonials);
  cacheLife(CATALOGUE_LIFE);
  const items = await get<ApiTestimonial[]>("/testimonials");
  return (items ?? []).map(toTestimonial);
}

export async function getUpcomingDepartures(limit = 5) {
  "use cache";
  cacheTag(CacheTags.trips);
  cacheLife(CATALOGUE_LIFE);
  const items = await get<{ trip: ApiTrip; departure: ApiDeparture }[]>(`/departures/upcoming?limit=${limit}`);
  return (items ?? []).map(({ trip, departure }) => {
    const t = toTrip(trip);
    return { trip: t, departure: t.departures.find((d) => d.id === departure.id)! };
  });
}

/**
 * generateStaticParams must return at least one entry with Cache Components.
 * When the catalogue is empty, prerender a placeholder that resolves to notFound().
 */
export function atLeastOne<T extends { slug: string }>(params: T[]): { slug: string }[] {
  return params.length ? params.map((p) => ({ slug: p.slug })) : [{ slug: "coming-soon" }];
}
