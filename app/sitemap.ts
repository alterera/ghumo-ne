import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/seo";
import { getTrips, getDestinations } from "@/lib/trips";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [trips, dests] = await Promise.all([getTrips(), getDestinations()]);
  const statics = ["/", "/trips", "/destinations", "/about", "/contact", "/faq", "/book", "/privacy", "/terms"];
  return [
    ...statics.map((p) => ({
      url: absoluteUrl(p),
      changeFrequency: (p === "/" || p === "/trips" ? "weekly" : "monthly") as "weekly" | "monthly",
      priority: p === "/" ? 1 : p === "/trips" ? 0.9 : 0.6,
    })),
    ...trips.map((t) => ({ url: absoluteUrl(`/trips/${t.slug}`), changeFrequency: "weekly" as const, priority: 0.8 })),
    ...dests.map((d) => ({ url: absoluteUrl(`/destinations/${d.slug}`), changeFrequency: "monthly" as const, priority: 0.7 })),
  ];
}
