import Link from "next/link";
import { Photo } from "@/components/ui/Photo";
import { formatDuration, formatPrice } from "@/lib/format";
import { getDestination } from "@/lib/data/destinations";
import type { Trip } from "@/lib/types";

export function TripCard({ trip, className = "" }: { trip: Trip; className?: string }) {
  const dest = getDestination(trip.destinationSlugs[0]);
  const next = trip.departures.find((d) => d.seatsLeft > 0);
  return (
    <article className={`group lift ${className}`}>
      <Link href={`/trips/${trip.slug}`} className="block">
        <div className="zoom-img relative aspect-[4/5] overflow-hidden rounded-sm">
          <Photo
            src={trip.gallery[0].src}
            alt={trip.gallery[0].alt}
            className="h-full w-full"
            sizes="(min-width:1024px) 30vw, 80vw"
          />
          <span className="absolute left-4 top-4 rounded-full bg-paper/95 px-3 py-1 text-xs font-medium tracking-wide text-ink">
            {formatDuration(trip.days, trip.nights)}
          </span>
          {next && next.seatsLeft <= 6 && (
            <span className="absolute bottom-4 left-4 rounded-full bg-ochre px-3 py-1 text-xs font-medium text-white">
              Only {next.seatsLeft} seats left
            </span>
          )}
        </div>
        <div className="mt-5">
          <p className="text-xs uppercase tracking-[0.18em] text-moss">
            {dest?.name} · {trip.difficulty}
          </p>
          <h3 className="mt-2 font-serif text-2xl leading-snug text-ink">{trip.title}</h3>
          <p className="mt-2 text-sm leading-relaxed text-stone">{trip.tagline}</p>
          <p className="mt-4 text-sm text-ink">
            From <span className="font-semibold">{formatPrice(trip.price)}</span>
            <span className="text-stone"> / person</span>
          </p>
        </div>
      </Link>
    </article>
  );
}
