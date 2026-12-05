// Shapes of the launch content originally written for the frontend demo.
export interface SeedTrip {
  slug: string;
  title: string;
  tagline: string;
  summary: string;
  destinationSlugs: string[];
  type: 'day' | 'multi';
  days: number;
  nights: number;
  difficulty: 'Easy' | 'Moderate' | 'Challenging';
  groupSize: string;
  price: number;
  startPoint: string;
  highlights: string[];
  itinerary: {
    day: number;
    title: string;
    description: string;
    meals: string[];
    stay?: string;
  }[];
  inclusions: string[];
  exclusions: string[];
  departures: {
    id: string;
    date: string;
    seatsTotal: number;
    seatsLeft: number;
    price?: number;
  }[];
  gallery: { src: string; alt: string }[];
  faqs: { q: string; a: string }[];
  documents?: string[];
  featured?: boolean;
}

export interface SeedDestination {
  slug: string;
  name: string;
  region: string;
  blurb: string;
  description: string;
  image: string;
  map: { x: number; y: number };
}

export interface SeedTestimonial {
  name: string;
  from: string;
  trip: string;
  quote: string;
}
