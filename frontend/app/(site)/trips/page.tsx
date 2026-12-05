import { Suspense } from "react";
import type { Metadata } from "next";
import { TripCard } from "@/components/trips/TripCard";
import { TripFilters } from "@/components/trips/TripFilters";
import { Reveal } from "@/components/motion/Reveal";
import { getDestinations, getTrips, type TripFilters as Filters } from "@/lib/trips";
import { buildMetadata } from "@/lib/seo";

export const metadata: Metadata = buildMetadata({
  title: "Trips: Day Trips & Multi-Day Journeys",
  description:
    "Browse group trips across Meghalaya, Bhutan, Sikkim, Assam and Arunachal. Filter by length, destination and difficulty. Dates, prices and seats shown upfront.",
  path: "/trips",
});

async function Results({ searchParams }: { searchParams: PageProps<"/trips">["searchParams"] }) {
  const sp = await searchParams;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  const type = one(sp.type);
  const filters: Filters = {
    type: type === "day" || type === "multi" ? type : undefined,
    destination: one(sp.destination),
    difficulty: one(sp.difficulty),
  };
  const [trips, destinations] = await Promise.all([getTrips(filters), getDestinations()]);
  return (
    <>
      <TripFilters current={filters} destinations={destinations} />
      <p className="mt-10 text-sm text-stone" aria-live="polite">
        {trips.length} {trips.length === 1 ? "trip" : "trips"}
      </p>
      {trips.length === 0 ? (
        <p className="mt-10 font-serif text-2xl">No trips match those filters yet. Try clearing one.</p>
      ) : (
        <ul className="mt-6 grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
          {trips.map((t) => (
            <li key={t.slug}>
              <TripCard trip={t} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

export default function TripsPage(props: PageProps<"/trips">) {
  return (
    <div className="mx-auto max-w-7xl px-5 pb-28 pt-32 md:px-8 md:pt-44">
      <Reveal>
        <p className="text-xs uppercase tracking-[0.3em] text-moss">All trips</p>
        <h1 className="mt-4 max-w-3xl font-serif text-5xl leading-tight md:text-7xl">
          Choose your journey.
        </h1>
        <p className="mt-6 max-w-xl text-stone">
          Every trip is led by local guides, capped at a small group, with the full plan and price on
          the page.
        </p>
      </Reveal>
      <div className="mt-14">
        <Suspense fallback={<div className="h-96" aria-busy />}>
          <Results searchParams={props.searchParams} />
        </Suspense>
      </div>
    </div>
  );
}
