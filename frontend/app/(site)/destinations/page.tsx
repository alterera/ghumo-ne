import Link from "next/link";
import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/PageHeader";
import { Photo } from "@/components/ui/Photo";
import { Reveal } from "@/components/motion/Reveal";
import { getDestinations } from "@/lib/trips";
import { buildMetadata } from "@/lib/seo";

export const metadata: Metadata = buildMetadata({
  title: "Destinations: Meghalaya, Bhutan, Sikkim & More",
  description:
    "Explore the places Ghumo Northeast travels to: Meghalaya, Bhutan, Kaziranga, Sikkim, Arunachal Pradesh and Nagaland.",
  path: "/destinations",
});

export default async function DestinationsPage() {
  const destinations = await getDestinations();
  return (
    <>
      <PageHeader
        eyebrow="Destinations"
        title="Places we know by heart."
        intro="Six regions, each with its own pace, weather and people. Start with where you want to be."
      />
      <ul className="mx-auto grid max-w-7xl gap-8 px-5 pb-28 sm:grid-cols-2 md:px-8 lg:grid-cols-3">
        {destinations.map((d, i) => (
          <Reveal as="li" key={d.slug} delay={(i % 3) * 0.08}>
            <Link href={`/destinations/${d.slug}`} className="group lift block">
              <div className="zoom-img aspect-[4/3] overflow-hidden rounded-sm">
                <Photo src={d.image} alt={`${d.name} landscape`} className="h-full w-full" sizes="(min-width:1024px) 33vw, 100vw" />
              </div>
              <p className="mt-4 text-xs uppercase tracking-[0.18em] text-moss">{d.region}</p>
              <h2 className="mt-1 font-serif text-3xl">{d.name}</h2>
              <p className="mt-2 text-sm text-stone">{d.blurb}</p>
            </Link>
          </Reveal>
        ))}
      </ul>
    </>
  );
}
