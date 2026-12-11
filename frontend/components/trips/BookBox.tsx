"use client";

import { useState } from "react";
import { CalendarDays, MessageCircle } from "lucide-react";
import { Card, CardContent } from "@/components/shadcn/card";
import { ButtonLink } from "@/components/ui/Button";
import { formatDate, formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";
import { whatsappLink } from "@/lib/whatsapp";
import type { Trip } from "@/lib/types";

/** Trip page booking box: pick a date, then Book now goes straight to the travellers step. */
export function BookBox({ trip }: { trip: Trip }) {
  const firstOpen = trip.departures.find((d) => d.seatsLeft > 0);
  const [selected, setSelected] = useState(firstOpen?.id ?? "");
  const departure = trip.departures.find((d) => d.id === selected);
  const price = departure?.price ?? trip.price;

  return (
    <Card className="gap-0 rounded-2xl py-0 shadow-sm lg:sticky lg:top-28" aria-label="Booking">
      <CardContent className="p-6">
        <p className="text-sm text-stone">{departure?.price ? "Price for this date" : "From"}</p>
        <p className="text-3xl font-semibold tracking-tight">
          {formatPrice(price)}
          <span className="text-base font-normal text-stone"> / person</span>
        </p>

        <h2 className="mb-3 mt-6 flex items-center gap-2 text-sm font-semibold">
          <CalendarDays className="size-4 text-moss" aria-hidden /> Choose a departure
        </h2>
        {trip.departures.length === 0 ? (
          <p className="rounded-xl bg-paper-2 p-4 text-sm text-stone">No dates open right now. Ask us about the next one.</p>
        ) : (
          <div role="radiogroup" aria-label="Departure date" className="max-h-72 space-y-2 overflow-y-auto pr-1">
            {trip.departures.map((d) => {
              const soldOut = d.seatsLeft === 0;
              const active = d.id === selected;
              return (
                <button
                  key={d.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  disabled={soldOut}
                  onClick={() => setSelected(d.id)}
                  className={cn(
                    "press flex w-full items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left text-sm disabled:cursor-not-allowed disabled:opacity-45",
                    active ? "border-forest bg-forest text-paper" : "border-line bg-white hover:border-ink",
                  )}
                >
                  <span className="font-semibold">{formatDate(d.date)}</span>
                  <span className={cn(active ? "text-paper/80" : d.seatsLeft > 0 && d.seatsLeft <= 6 ? "font-medium text-ochre-dark" : "text-stone")}>
                    {soldOut ? "Sold out" : `${d.seatsLeft} seats left`}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {departure ? (
          <ButtonLink href={`/book?trip=${trip.slug}&date=${departure.id}`} className="mt-5 h-12 w-full">
            Book now
          </ButtonLink>
        ) : (
          <ButtonLink href={`/book?trip=${trip.slug}`} className="mt-5 h-12 w-full">
            Book this trip
          </ButtonLink>
        )}
        <p className="mt-3 text-center text-xs text-stone">No payment needed to hold your seats.</p>
        <a
          href={whatsappLink(`Hi! I have a question about "${trip.title}".`)}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-4 flex items-center justify-center gap-2 border-t border-line pt-4 text-sm font-medium hover:text-moss"
        >
          <MessageCircle className="size-4" aria-hidden /> Ask a question on WhatsApp
        </a>
      </CardContent>
    </Card>
  );
}
