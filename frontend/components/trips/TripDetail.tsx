import Link from "next/link";
import { Photo } from "@/components/ui/Photo";
import { ButtonLink } from "@/components/ui/Button";
import { Reveal } from "@/components/motion/Reveal";
import { formatDate, formatDuration, formatPrice } from "@/lib/format";
import { whatsappLink } from "@/lib/whatsapp";
import type { Trip } from "@/lib/types";

export function QuickFacts({ trip }: { trip: Trip }) {
  const facts = [
    ["Duration", formatDuration(trip.days, trip.nights)],
    ["Difficulty", trip.difficulty],
    ["Group size", trip.groupSize],
    ["Starts from", trip.startPoint],
  ];
  return (
    <dl className="grid grid-cols-2 gap-6 border-y border-line py-6 md:grid-cols-4">
      {facts.map(([k, v]) => (
        <div key={k}>
          <dt className="text-xs uppercase tracking-[0.2em] text-stone">{k}</dt>
          <dd className="mt-1 font-serif text-xl">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Itinerary({ trip }: { trip: Trip }) {
  return (
    <ol className="divide-y divide-line border-y border-line">
      {trip.itinerary.map((d, i) => (
        <li key={d.day}>
          <details className="group py-5" open={i === 0}>
            <summary className="flex cursor-pointer list-none items-start gap-5 [&::-webkit-details-marker]:hidden">
              <span className="w-16 shrink-0 font-serif text-2xl text-ochre-dark">
                {trip.days === 1 ? "Day" : `Day ${d.day}`}
              </span>
              <span className="flex-1 font-serif text-xl">{d.title}</span>
              <span aria-hidden className="mt-1 text-xl transition-transform duration-200 group-open:rotate-45">+</span>
            </summary>
            <div className="mt-4 pl-0 text-stone md:pl-[84px]">
              <p className="leading-relaxed">{d.description}</p>
              <p className="mt-3 text-sm">
                {d.meals.length > 0 && <span>Meals: {d.meals.join(", ")}. </span>}
                {d.stay && <span>Stay: {d.stay}.</span>}
              </p>
            </div>
          </details>
        </li>
      ))}
    </ol>
  );
}

function List({ items, tone }: { items: string[]; tone: "yes" | "no" }) {
  return (
    <ul className="space-y-3 text-sm">
      {items.map((i) => (
        <li key={i} className="flex gap-3">
          <span aria-hidden className={tone === "yes" ? "text-moss" : "text-stone"}>{tone === "yes" ? "✓" : "✕"}</span>
          {i}
        </li>
      ))}
    </ul>
  );
}

export function TripBody({ trip }: { trip: Trip }) {
  return (
    <div className="space-y-20">
      <section aria-labelledby="highlights">
        <h2 id="highlights" className="font-serif text-3xl md:text-4xl">Highlights</h2>
        <ul className="mt-6 grid gap-4 sm:grid-cols-2">
          {trip.highlights.map((h) => (
            <li key={h} className="border-l-2 border-ochre pl-4">{h}</li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="itinerary">
        <h2 id="itinerary" className="mb-6 font-serif text-3xl md:text-4xl">The plan, day by day</h2>
        <Itinerary trip={trip} />
      </section>

      <section aria-labelledby="included" className="grid gap-10 md:grid-cols-2">
        <div>
          <h2 id="included" className="mb-5 font-serif text-3xl">Included</h2>
          <List items={trip.inclusions} tone="yes" />
        </div>
        <div>
          <h2 className="mb-5 font-serif text-3xl">Not included</h2>
          <List items={trip.exclusions} tone="no" />
        </div>
      </section>

      {trip.documents && trip.documents.length > 0 && (
        <section aria-labelledby="docs">
          <h2 id="docs" className="mb-5 font-serif text-3xl">What to carry</h2>
          <List items={trip.documents} tone="yes" />
        </section>
      )}

      <section aria-labelledby="faqs">
        <h2 id="faqs" className="mb-6 font-serif text-3xl md:text-4xl">Good to know</h2>
        <div className="divide-y divide-line border-y border-line">
          {trip.faqs.map((f) => (
            <details key={f.q} className="group py-5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium [&::-webkit-details-marker]:hidden">
                {f.q}
                <span aria-hidden className="text-xl transition-transform duration-200 group-open:rotate-45">+</span>
              </summary>
              <p className="mt-3 leading-relaxed text-stone">{f.a}</p>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}

export function PriceBox({ trip }: { trip: Trip }) {
  return (
    <aside
      aria-label="Booking"
      className="rounded-sm border border-line bg-paper-2 p-6 lg:sticky lg:top-28"
    >
      <p className="text-sm text-stone">From</p>
      <p className="font-serif text-4xl">
        {formatPrice(trip.price)}
        <span className="text-base text-stone"> / person</span>
      </p>
      <h2 className="mt-6 text-xs uppercase tracking-[0.2em] text-stone">Upcoming departures</h2>
      <ul className="mt-3 divide-y divide-line">
        {trip.departures.map((d) => (
          <li key={d.id} className="flex items-center justify-between gap-3 py-3 text-sm">
            <span>
              <span className="block font-medium">{formatDate(d.date)}</span>
              <span className={d.seatsLeft === 0 ? "text-stone" : d.seatsLeft <= 6 ? "text-ochre-dark" : "text-stone"}>
                {d.seatsLeft === 0 ? "Sold out" : `${d.seatsLeft} seats left`}
              </span>
            </span>
            {d.seatsLeft > 0 ? (
              <Link
                href={`/book?trip=${trip.slug}&date=${d.id}`}
                className="press rounded-full border border-ink/30 px-4 py-1.5 hover:bg-ink hover:text-paper"
              >
                Select
              </Link>
            ) : null}
          </li>
        ))}
      </ul>
      <ButtonLink href={`/book?trip=${trip.slug}`} className="mt-5 w-full">
        Book this trip
      </ButtonLink>
      <a
        href={whatsappLink(`Hi! I have a question about "${trip.title}".`)}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-3 block text-center text-sm underline underline-offset-4"
      >
        Ask a question on WhatsApp
      </a>
    </aside>
  );
}

export function TripGallery({ trip }: { trip: Trip }) {
  return (
    <div className="grid gap-3 md:grid-cols-[2fr_1fr]">
      <Photo src={trip.gallery[0].src} alt={trip.gallery[0].alt} priority className="aspect-[16/10] w-full" sizes="(min-width:768px) 66vw, 100vw" />
      {trip.gallery[1] && (
        <Reveal>
          <Photo src={trip.gallery[1].src} alt={trip.gallery[1].alt} className="hidden aspect-[4/5] w-full md:block md:h-full" sizes="33vw" />
        </Reveal>
      )}
    </div>
  );
}
