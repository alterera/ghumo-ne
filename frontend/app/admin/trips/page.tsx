import { Suspense } from "react";
import Link from "next/link";
import { ButtonLink } from "@/components/ui/Button";
import { getAdminTrips } from "@/lib/admin";
import { formatPrice } from "@/lib/format";

export const metadata = { title: "Trips" };

async function TripsTable() {
  const trips = await getAdminTrips();
  return (
    <div className="mt-8 overflow-x-auto">
      <table className="w-full min-w-[640px] text-left text-sm">
        <thead className="border-b border-line text-xs uppercase tracking-[0.15em] text-stone">
          <tr>
            <th className="py-3 pr-4">Title</th>
            <th className="py-3 pr-4">Status</th>
            <th className="py-3 pr-4">Length</th>
            <th className="py-3 pr-4">Price</th>
            <th className="py-3 pr-4">Upcoming departures</th>
            <th className="py-3 pr-4">Seats booked</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {trips.map((t) => {
            const upcoming = t.departures.filter((d) => d.status === "SCHEDULED");
            return (
              <tr key={t.id}>
                <td className="py-4 pr-4">
                  {t.status === "PUBLISHED" ? (
                    <Link href={`/trips/${t.slug}`} className="font-medium hover:text-ochre-dark">{t.title}</Link>
                  ) : (
                    <span className="font-medium">{t.title}</span>
                  )}
                </td>
                <td className="py-4 pr-4 text-xs uppercase tracking-wide">{t.status.toLowerCase()}</td>
                <td className="py-4 pr-4">{t.durationDays}D / {t.durationNights}N</td>
                <td className="py-4 pr-4">{formatPrice(t.basePricePaise / 100)}</td>
                <td className="py-4 pr-4">{upcoming.length}</td>
                <td className="py-4 pr-4">
                  {upcoming.reduce((n, d) => n + d.seatsBooked, 0)} / {upcoming.reduce((n, d) => n + d.seatsTotal, 0)}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export default function AdminTrips() {
  return (
    <>
      <div className="flex items-center justify-between">
        <h1 className="font-serif text-4xl">Trips</h1>
        <ButtonLink href="/admin/trips/new">New trip</ButtonLink>
      </div>
      <Suspense fallback={<div className="mt-8 h-40" aria-busy />}>
        <TripsTable />
      </Suspense>
    </>
  );
}
