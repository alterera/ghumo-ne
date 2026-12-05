import type { Destination, Testimonial, Trip } from "@/lib/types";
import type { ApiDestination, ApiTestimonial, ApiTrip } from "./types";

const DIFFICULTY = { EASY: "Easy", MODERATE: "Moderate", CHALLENGING: "Challenging" } as const;

export const rupees = (paise: number) => Math.round(paise / 100);

/** API trip → the shape the UI components were built around (prices in rupees). */
export function toTrip(t: ApiTrip): Trip {
  return {
    id: t.id,
    slug: t.slug,
    title: t.title,
    tagline: t.tagline,
    summary: t.summary,
    destinationSlugs: t.destinations.map((d) => d.slug),
    destinations: t.destinations,
    type: t.type === "DAY" ? "day" : "multi",
    days: t.durationDays,
    nights: t.durationNights,
    difficulty: DIFFICULTY[t.difficulty],
    groupSize: t.groupSize,
    price: rupees(t.fromPricePaise),
    startPoint: t.startPoint,
    highlights: t.highlights,
    itinerary: t.itinerary.map((d) => ({
      day: d.dayNumber,
      title: d.title,
      description: d.description,
      meals: d.meals,
      stay: d.stay ?? undefined,
    })),
    inclusions: t.inclusions,
    exclusions: t.exclusions,
    departures: t.departures.map((d) => ({
      id: d.id,
      date: d.startDate,
      seatsTotal: d.seatsTotal,
      seatsLeft: d.seatsAvailable,
      price: rupees(d.pricePaise),
    })),
    gallery: t.images.length
      ? t.images.map((i) => ({ src: i.url, alt: i.alt }))
      : [{ src: `tone:${t.destinations[0]?.slug ?? "meghalaya"}`, alt: t.title }],
    faqs: t.faqs.map((f) => ({ q: f.question, a: f.answer })),
    documents: t.documents,
    featured: t.isFeatured,
    seoTitle: t.seoTitle,
    seoDescription: t.seoDescription,
    updatedAt: t.updatedAt,
  };
}

export function toDestination(d: ApiDestination): Destination {
  return {
    slug: d.slug,
    name: d.name,
    region: d.region,
    blurb: d.blurb,
    description: d.description,
    image: d.imageUrl,
    map: d.map ?? { x: 50, y: 50 },
  };
}

export function toTestimonial(t: ApiTestimonial): Testimonial {
  return { name: t.authorName, from: t.authorLocation, trip: t.tripTitle, quote: t.quote };
}
