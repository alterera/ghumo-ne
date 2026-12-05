import Link from "next/link";
import { Reveal } from "@/components/motion/Reveal";
import { getUpcomingDepartures } from "@/lib/trips";
import { formatDate, formatDuration, formatPrice } from "@/lib/format";

export async function Departures() {
  const items = await getUpcomingDepartures(5);
  return (
    <section className="mx-auto max-w-7xl px-5 py-20 md:px-8 md:py-32" aria-labelledby="dep-title">
      <Reveal>
        <p className="text-xs uppercase tracking-[0.3em] text-moss">Upcoming departures</p>
        <h2 id="dep-title" className="mt-4 max-w-2xl font-serif text-4xl leading-tight md:text-6xl">
          Join a group that is already forming.
        </h2>
      </Reveal>
      <ul className="mt-12 divide-y divide-line border-y border-line">
        {items.map(({ trip, departure }, i) => (
          <Reveal as="li" key={departure.id} delay={i * 0.06} y={10}>
            <Link
              href={`/book?trip=${trip.slug}&date=${departure.id}`}
              className="group grid items-center gap-3 py-6 md:grid-cols-[160px_1fr_auto_auto] md:gap-8"
            >
              <span className="font-serif text-2xl">{formatDate(departure.date, { year: undefined })}</span>
              <span>
                <span className="block text-lg">{trip.title}</span>
                <span className="text-sm text-stone">{formatDuration(trip.days, trip.nights)} · {trip.startPoint}</span>
              </span>
              <span className={`text-sm ${departure.seatsLeft <= 6 ? "font-medium text-ochre-dark" : "text-stone"}`}>
                {departure.seatsLeft} of {departure.seatsTotal} seats left
              </span>
              <span className="flex items-center gap-3 text-sm">
                {formatPrice(departure.price ?? trip.price)}
                <span className="rounded-full border border-ink/30 px-4 py-1.5 transition-colors duration-200 group-hover:bg-ink group-hover:text-paper">
                  Join
                </span>
              </span>
            </Link>
          </Reveal>
        ))}
      </ul>
    </section>
  );
}
