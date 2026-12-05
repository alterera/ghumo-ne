import * as z from "zod";

export const itineraryDaySchema = z.object({
  day: z.number().int().positive(),
  title: z.string().min(2),
  description: z.string().min(10),
  meals: z.array(z.string()),
  stay: z.string().optional(),
});

export const departureSchema = z.object({
  id: z.string(),
  date: z.string(), // ISO yyyy-mm-dd
  seatsTotal: z.number().int().positive(),
  seatsLeft: z.number().int().min(0),
  price: z.number().positive().optional(), // overrides trip price
});

export const tripSchema = z.object({
  id: z.string().optional(),
  slug: z.string().min(2),
  title: z.string().min(3),
  tagline: z.string(),
  summary: z.string(),
  destinationSlugs: z.array(z.string()).min(1),
  type: z.enum(["day", "multi"]),
  days: z.number().int().positive(),
  nights: z.number().int().min(0),
  difficulty: z.enum(["Easy", "Moderate", "Challenging"]),
  groupSize: z.string(),
  price: z.number().positive(),
  startPoint: z.string(),
  highlights: z.array(z.string()),
  itinerary: z.array(itineraryDaySchema),
  inclusions: z.array(z.string()),
  exclusions: z.array(z.string()),
  departures: z.array(departureSchema),
  gallery: z.array(z.object({ src: z.string(), alt: z.string() })),
  faqs: z.array(z.object({ q: z.string(), a: z.string() })),
  documents: z.array(z.string()).optional(),
  featured: z.boolean().optional(),
  destinations: z.array(z.object({ slug: z.string(), name: z.string() })).optional(),
  seoTitle: z.string().nullable().optional(),
  seoDescription: z.string().nullable().optional(),
  updatedAt: z.string().optional(),
});

export type Trip = z.infer<typeof tripSchema>;
export type ItineraryDay = z.infer<typeof itineraryDaySchema>;
export type Departure = z.infer<typeof departureSchema>;

export type Destination = {
  slug: string;
  name: string;
  region: string;
  blurb: string;
  description: string;
  image: string;
  // position on stylised map, percentage of the map box
  map: { x: number; y: number };
};

export type Testimonial = {
  name: string;
  from: string;
  trip: string;
  quote: string;
};

export const bookingSchema = z.object({
  tripSlug: z.string().min(1),
  departureId: z.string().min(1),
  travellers: z.number().int().min(1).max(12),
  name: z.string().min(2, "Enter your full name"),
  phone: z
    .string()
    .regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit mobile number"),
  email: z.union([z.email("Enter a valid email"), z.literal("")]),
  notes: z.string().max(500).optional(),
});
export type BookingInput = z.infer<typeof bookingSchema>;
