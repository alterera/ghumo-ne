import { ArrowRight } from "lucide-react";
import { Reveal } from "@/components/motion/Reveal";
import { TripCard } from "@/components/trips/TripCard";
import { ButtonLink } from "@/components/ui/Button";
import { getFeaturedTrips } from "@/lib/trips";

export async function JourneysRail() {
  const trips = (await getFeaturedTrips()).slice(0, 6);
  if (trips.length === 0) return null;
  return (
    <section className="bg-paper-2 py-20 md:py-28" aria-labelledby="journeys-title">
      <div className="mx-auto max-w-7xl px-5 md:px-8">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <Reveal>
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-moss">Featured journeys</p>
            <h2 id="journeys-title" className="mt-4 max-w-xl font-serif text-4xl leading-tight md:text-5xl">
              From one day to one week.
            </h2>
            <p className="mt-4 max-w-lg text-stone">
              Hand-picked routes with fixed departures, local guides and small groups.
            </p>
          </Reveal>
          <ButtonLink href="/trips" variant="outline" className="hidden md:inline-flex">
            See all trips <ArrowRight className="size-4" aria-hidden />
          </ButtonLink>
        </div>
      </div>

      {/* Phones: swipeable rail. Tablet and up: a tidy grid. */}
      <div className="no-scrollbar mx-auto mt-12 flex max-w-7xl snap-x snap-mandatory gap-5 overflow-x-auto px-5 pb-2 md:grid md:grid-cols-2 md:gap-6 md:overflow-visible md:px-8 lg:grid-cols-3">
        {trips.map((t, i) => (
          <Reveal key={t.slug} delay={Math.min(i, 3) * 0.08} className="w-[82vw] max-w-sm shrink-0 snap-start md:w-auto md:max-w-none">
            <TripCard trip={t} />
          </Reveal>
        ))}
      </div>

      <div className="mt-10 px-5 md:hidden">
        <ButtonLink href="/trips" variant="outline" className="w-full">
          See all trips <ArrowRight className="size-4" aria-hidden />
        </ButtonLink>
      </div>
    </section>
  );
}
