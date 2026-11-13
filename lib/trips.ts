import { trips } from "./data/trips";
import { destinations, getDestination } from "./data/destinations";
import { testimonials } from "./data/testimonials";
import type { Trip } from "./types";

// Swap-point: replace these with real API calls later. UI depends only on these signatures.

export type TripFilters = {
  type?: "day" | "multi";
  destination?: string;
  difficulty?: string;
  month?: string; // yyyy-mm
};

export async function getTrips(filters: TripFilters = {}): Promise<Trip[]> {
  return trips.filter((t) => {
    if (filters.type && t.type !== filters.type) return false;
    if (filters.destination && !t.destinationSlugs.includes(filters.destination)) return false;
    if (filters.difficulty && t.difficulty !== filters.difficulty) return false;
    if (filters.month && !t.departures.some((d) => d.date.startsWith(filters.month!))) return false;
    return true;
  });
}

export async function getFeaturedTrips() {
  return trips.filter((t) => t.featured);
}

export async function getTripBySlug(slug: string) {
  return trips.find((t) => t.slug === slug);
}

export async function getTripSlugs() {
  return trips.map((t) => t.slug);
}

export async function getDestinations() {
  return destinations;
}

export async function getDestinationBySlug(slug: string) {
  return getDestination(slug);
}

export async function getTestimonials() {
  return testimonials;
}

export async function getUpcomingDepartures(limit = 5) {
  "use cache";
  const today = new Date().toISOString().slice(0, 10);
  return trips
    .flatMap((t) => t.departures.map((d) => ({ trip: t, departure: d })))
    .filter(({ departure }) => departure.date >= today && departure.seatsLeft > 0)
    .sort((a, b) => a.departure.date.localeCompare(b.departure.date))
    .slice(0, limit);
}
