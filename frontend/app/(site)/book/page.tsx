import { Suspense } from "react";
import type { Metadata } from "next";
import { BookingWizard } from "@/components/booking/BookingWizard";
import { PageHeader } from "@/components/layout/PageHeader";
import { getTrips } from "@/lib/trips";
import { getSession } from "@/lib/auth";
import { buildMetadata } from "@/lib/seo";

export const metadata: Metadata = {
  ...buildMetadata({
    title: "Book a Trip",
    description: "Reserve your seat on a Ghumo Northeast group trip in four simple steps.",
    path: "/book",
  }),
};

async function Wizard({ searchParams }: { searchParams: PageProps<"/book">["searchParams"] }) {
  const sp = await searchParams;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  const [trips, session] = await Promise.all([getTrips(), getSession()]);
  return (
    <BookingWizard
      trips={trips}
      initialTrip={one(sp.trip)}
      initialDeparture={one(sp.date)}
      verifiedPhone={session?.phone}
    />
  );
}

export default function BookPage(props: PageProps<"/book">) {
  return (
    <>
      <PageHeader
        eyebrow="Booking"
        title="Reserve your seat."
        intro="Four short steps. No payment now: we hold your seats and confirm everything with you on WhatsApp."
      />
      <div className="mx-auto max-w-7xl px-5 pb-28 md:px-8">
        <Suspense fallback={<div className="h-96" aria-busy />}>
          <Wizard searchParams={props.searchParams} />
        </Suspense>
      </div>
    </>
  );
}
