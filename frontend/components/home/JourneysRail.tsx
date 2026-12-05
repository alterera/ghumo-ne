import Link from "next/link";
import { Reveal } from "@/components/motion/Reveal";
import { TripCard } from "@/components/trips/TripCard";
import { getFeaturedTrips } from "@/lib/trips";

export async function JourneysRail() {
  const trips = await getFeaturedTrips();
  return (
    <section className="bg-paper-2 py-20 md:py-32" aria-labelledby="journeys-title">
      <div className="mx-auto max-w-7xl px-5 md:px-8">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <Reveal>
            <p className="text-xs uppercase tracking-[0.3em] text-moss">Featured journeys</p>
            <h2 id="journeys-title" className="mt-4 max-w-xl font-serif text-4xl leading-tight md:text-6xl">
              From one day to one week.
            </h2>
          </Reveal>
          <Link href="/trips" className="text-sm underline decoration-ochre decoration-2 underline-offset-8">
            See all trips
          </Link>
        </div>
      </div>
      <div className="no-scrollbar mt-12 flex snap-x snap-mandatory gap-6 overflow-x-auto px-5 pb-4 md:px-[max(2rem,calc((100vw-80rem)/2+2rem))]">
        {trips.map((t, i) => (
          <Reveal key={t.slug} delay={i * 0.1} className="w-[78vw] shrink-0 snap-start md:w-[380px]">
            <TripCard trip={t} />
          </Reveal>
        ))}
      </div>
    </section>
  );
}
