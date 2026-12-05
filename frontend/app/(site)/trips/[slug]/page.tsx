import { notFound } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { PriceBox, QuickFacts, TripBody, TripGallery } from "@/components/trips/TripDetail";
import { JsonLd } from "@/components/seo/JsonLd";
import { atLeastOne, getTrips, getTripBySlug } from "@/lib/trips";
import { absoluteUrl, buildMetadata, siteConfig } from "@/lib/seo";

export async function generateStaticParams() {
  return atLeastOne(await getTrips());
}

export async function generateMetadata({ params }: PageProps<"/trips/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const trip = await getTripBySlug(slug);
  if (!trip) return {};
  return buildMetadata({
    title: trip.seoTitle || trip.title,
    description: trip.seoDescription || trip.summary.slice(0, 158),
    path: `/trips/${trip.slug}`,
    image: trip.gallery[0]?.src.startsWith("tone:") ? undefined : trip.gallery[0]?.src,
  });
}

export default async function TripPage({ params }: PageProps<"/trips/[slug]">) {
  const { slug } = await params;
  const trip = await getTripBySlug(slug);
  if (!trip) notFound();

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "TouristTrip",
        name: trip.title,
        description: trip.summary,
        url: absoluteUrl(`/trips/${trip.slug}`),
        image: trip.gallery.filter((g) => !g.src.startsWith("tone:")).map((g) => absoluteUrl(g.src)),
        touristType: "Group travellers",
        provider: { "@type": "TravelAgency", name: siteConfig.name, url: siteConfig.url },
        offers: trip.departures.map((d) => ({
          "@type": "Offer",
          price: d.price ?? trip.price,
          priceCurrency: "INR",
          availability: d.seatsLeft > 0 ? "https://schema.org/InStock" : "https://schema.org/SoldOut",
          validFrom: d.date,
          url: absoluteUrl(`/book?trip=${trip.slug}&date=${d.id}`),
        })),
        itinerary: trip.itinerary.map((d) => ({ "@type": "ListItem", position: d.day, name: d.title })),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: absoluteUrl("/") },
          { "@type": "ListItem", position: 2, name: "Trips", item: absoluteUrl("/trips") },
          { "@type": "ListItem", position: 3, name: trip.title, item: absoluteUrl(`/trips/${trip.slug}`) },
        ],
      },
      ...(trip.faqs.length
        ? [
            {
              "@type": "FAQPage",
              mainEntity: trip.faqs.map((f) => ({
                "@type": "Question",
                name: f.q,
                acceptedAnswer: { "@type": "Answer", text: f.a },
              })),
            },
          ]
        : []),
    ],
  };

  return (
    <article className="mx-auto max-w-7xl px-5 pb-28 pt-28 md:px-8 md:pt-36">
      <JsonLd data={jsonLd} />
      <nav aria-label="Breadcrumb" className="text-sm text-stone">
        <Link href="/" className="hover:text-ink">Home</Link> /{" "}
        <Link href="/trips" className="hover:text-ink">Trips</Link> / <span className="text-ink">{trip.title}</span>
      </nav>
      <header className="mt-6">
        <h1 className="max-w-4xl font-serif text-4xl leading-tight md:text-7xl">{trip.title}</h1>
        <p className="mt-4 max-w-2xl text-lg text-stone">{trip.summary}</p>
      </header>
      <div className="mt-10">
        <TripGallery trip={trip} />
      </div>
      <div className="mt-10">
        <QuickFacts trip={trip} />
      </div>
      <div className="mt-14 grid gap-14 lg:grid-cols-[1fr_360px]">
        <TripBody trip={trip} />
        <PriceBox trip={trip} />
      </div>
    </article>
  );
}
