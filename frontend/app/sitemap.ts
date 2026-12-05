import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/seo";
import { getDestinations, getTrips } from "@/lib/trips";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [trips, destinations] = await Promise.all([getTrips(), getDestinations()]);
  const latestTrip = trips.reduce<string | undefined>(
    (latest, t) => (t.updatedAt && (!latest || t.updatedAt > latest) ? t.updatedAt : latest),
    undefined,
  );

  const statics: { path: string; priority: number; freq: "daily" | "weekly" | "monthly" | "yearly" }[] = [
    { path: "/", priority: 1, freq: "daily" },
    { path: "/trips", priority: 0.9, freq: "daily" },
    { path: "/destinations", priority: 0.8, freq: "weekly" },
    { path: "/about", priority: 0.5, freq: "monthly" },
    { path: "/contact", priority: 0.5, freq: "monthly" },
    { path: "/faq", priority: 0.5, freq: "monthly" },
    { path: "/privacy", priority: 0.2, freq: "yearly" },
    { path: "/terms", priority: 0.2, freq: "yearly" },
  ];

  return [
    ...statics.map((s) => ({
      url: absoluteUrl(s.path),
      changeFrequency: s.freq,
      priority: s.priority,
      ...(s.path === "/" || s.path === "/trips" ? { lastModified: latestTrip } : {}),
    })),
    ...trips.map((t) => ({
      url: absoluteUrl(`/trips/${t.slug}`),
      lastModified: t.updatedAt,
      changeFrequency: "weekly" as const,
      priority: 0.8,
      images: t.gallery.filter((g) => !g.src.startsWith("tone:")).map((g) => absoluteUrl(g.src)),
    })),
    ...destinations.map((d) => ({
      url: absoluteUrl(`/destinations/${d.slug}`),
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
  ];
}
