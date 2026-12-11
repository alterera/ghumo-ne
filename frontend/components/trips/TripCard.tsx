import Link from "next/link";
import { ArrowUpRight, CalendarDays, Clock, MapPin } from "lucide-react";
import { Badge } from "@/components/shadcn/badge";
import { Card, CardContent, CardFooter } from "@/components/shadcn/card";
import { Photo } from "@/components/ui/Photo";
import { formatDate, formatDuration, formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Trip } from "@/lib/types";

export function TripCard({ trip, className = "" }: { trip: Trip; className?: string }) {
  const dest = trip.destinations?.[0];
  const next = trip.departures.find((d) => d.seatsLeft > 0);
  const cover = trip.gallery[0];
  return (
    <Card
      className={cn(
        "group relative h-full gap-0 overflow-hidden rounded-2xl border-line/70 bg-card py-0 shadow-none transition-[box-shadow,transform] duration-300 ease-[var(--ease-out)] hover:-translate-y-1 hover:shadow-xl hover:shadow-ink/5",
        className,
      )}
    >
      <div className="zoom-img relative aspect-[4/3] overflow-hidden">
        {cover && (
          <Photo src={cover.src} alt={cover.alt} className="h-full w-full" sizes="(min-width:1024px) 30vw, (min-width:768px) 45vw, 85vw" />
        )}
        <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-3.5">
          <Badge className="gap-1 bg-paper/95 px-2.5 py-1 text-ink backdrop-blur">
            <Clock aria-hidden /> {formatDuration(trip.days, trip.nights)}
          </Badge>
          {next && next.seatsLeft <= 6 && (
            <Badge className="bg-ochre px-2.5 py-1 text-white">Only {next.seatsLeft} left</Badge>
          )}
        </div>
      </div>

      <CardContent className="flex flex-1 flex-col px-5 pt-5">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium text-moss">
          {dest && (
            <span className="inline-flex items-center gap-1">
              <MapPin className="size-3.5" aria-hidden /> {dest.name}
            </span>
          )}
          <span className="rounded-full bg-paper-2 px-2 py-0.5 capitalize text-stone">{trip.difficulty}</span>
        </div>
        <h3 className="mt-3 text-xl font-semibold leading-snug tracking-tight text-ink">
          {/* Stretched link: the whole card is clickable, with one accessible name. */}
          <Link href={`/trips/${trip.slug}`} className="after:absolute after:inset-0 focus-visible:outline-none">
            {trip.title}
          </Link>
        </h3>
        <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-stone">{trip.tagline}</p>
      </CardContent>

      <CardFooter className="mt-5 items-end justify-between gap-3 border-t border-line/70 px-5 py-4">
        <div>
          <p className="text-xs text-stone">From</p>
          <p className="text-lg font-semibold leading-tight text-ink">
            {formatPrice(trip.price)}
            <span className="text-xs font-normal text-stone"> / person</span>
          </p>
        </div>
        <div className="flex items-center gap-3">
          {next && (
            <span className="hidden items-center gap-1 text-xs text-stone sm:inline-flex">
              <CalendarDays className="size-3.5" aria-hidden /> {formatDate(next.date, { year: undefined })}
            </span>
          )}
          <span
            className="flex size-9 items-center justify-center rounded-full bg-forest text-paper transition-colors duration-200 group-hover:bg-ochre"
            aria-hidden
          >
            <ArrowUpRight className="size-4 transition-transform duration-200 group-hover:rotate-45" />
          </span>
        </div>
      </CardFooter>
    </Card>
  );
}
