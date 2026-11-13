import { notFound } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { Photo } from "@/components/ui/Photo";
import { TripCard } from "@/components/trips/TripCard";
import { JsonLd } from "@/components/seo/JsonLd";
import { destinations } from "@/lib/data/destinations";
import { getDestinationBySlug, getTrips } from "@/lib/trips";
import { absoluteUrl, buildMetadata } from "@/lib/seo";

export function generateStaticParams() {
  return destinations.map((d) => ({ slug: d.slug }));
}

export async function generateMetadata({ params }: PageProps<"/destinations/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const d = await getDestinationBySlug(slug);
  if (!d) return {};
  return buildMetadata({
    title: `${d.name} Trips: Group Tours & Itineraries`,
    description: `${d.blurb} ${d.description}`.slice(0, 158),
    path: `/destinations/${d.slug}`,
  });
}

export default async function DestinationPage({ params }: PageProps<"/destinations/[slug]">) {
  const { slug } = await params;
  const d = await getDestinationBySlug(slug);
  if (!d) notFound();
  const trips = await getTrips({ destination: slug });

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "TouristDestination",
          name: d.name,
          description: d.description,
          url: absoluteUrl(`/destinations/${d.slug}`),
        }}
      />
      <section className="relative flex min-h-[70svh] items-end overflow-hidden bg-forest text-paper">
        <Photo src={d.image} alt={`${d.name} landscape`} priority className="absolute inset-0 h-full w-full" />
        <div className="absolute inset-0 bg-gradient-to-t from-ink/80 to-ink/20" aria-hidden />
        <div className="relative mx-auto w-full max-w-7xl px-5 pb-14 pt-40 md:px-8">
          <p className="text-xs uppercase tracking-[0.3em] text-ochre">{d.region}</p>
          <h1 className="mt-3 font-serif text-5xl md:text-8xl">{d.name}</h1>
          <p className="mt-4 max-w-xl text-lg text-paper/85">{d.blurb}</p>
        </div>
      </section>
      <div className="mx-auto max-w-7xl px-5 py-20 md:px-8">
        <p className="max-w-3xl font-serif text-2xl leading-relaxed md:text-3xl">{d.description}</p>
        <h2 className="mt-20 font-serif text-3xl md:text-5xl">Trips to {d.name}</h2>
        {trips.length === 0 ? (
          <p className="mt-6 text-stone">
            No trips listed right now. <Link href="/contact" className="underline">Ask us</Link> about
            custom departures.
          </p>
        ) : (
          <ul className="mt-10 grid gap-10 sm:grid-cols-2 lg:grid-cols-3">
            {trips.map((t) => (
              <li key={t.slug}>
                <TripCard trip={t} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
