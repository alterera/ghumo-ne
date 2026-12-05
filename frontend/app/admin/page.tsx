import { Suspense } from "react";
import Link from "next/link";
import { ButtonLink } from "@/components/ui/Button";
import { getDashboardSummary } from "@/lib/admin";
import { formatDate, formatPrice } from "@/lib/format";

async function Summary() {
  const s = await getDashboardSummary();
  const stats = [
    ["Pending bookings", s.pendingBookings, "/admin/bookings?status=PENDING"],
    ["Confirmed this month", s.confirmedThisMonth, "/admin/bookings?status=CONFIRMED"],
    ["Collected this month", formatPrice(s.revenueThisMonthPaise / 100), null],
    ["New enquiries", s.newEnquiries, null],
    ["Published trips", s.publishedTrips, "/admin/trips"],
  ] as const;

  return (
    <>
      <dl className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {stats.map(([label, value, href]) => (
          <div key={label} className="rounded-sm border border-line bg-paper-2 p-5">
            <dt className="text-xs uppercase tracking-[0.2em] text-stone">{label}</dt>
            <dd className="mt-1 font-serif text-3xl">
              {href ? <Link href={href} className="hover:text-ochre-dark">{value}</Link> : value}
            </dd>
          </div>
        ))}
      </dl>

      <h2 className="mt-12 font-serif text-2xl">Departures in the next 30 days</h2>
      {s.upcomingDepartures.length === 0 ? (
        <p className="mt-3 text-stone">No departures scheduled.</p>
      ) : (
        <table className="mt-4 w-full min-w-[520px] text-left text-sm">
          <thead className="border-b border-line text-xs uppercase tracking-[0.15em] text-stone">
            <tr><th className="py-3 pr-4">Date</th><th className="py-3 pr-4">Trip</th><th className="py-3 pr-4">Seats booked</th></tr>
          </thead>
          <tbody className="divide-y divide-line">
            {s.upcomingDepartures.map((d) => (
              <tr key={d.id}>
                <td className="py-3 pr-4">{formatDate(d.startDate)}</td>
                <td className="py-3 pr-4">{d.trip.title}</td>
                <td className="py-3 pr-4">{d.seatsBooked} / {d.seatsTotal}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  );
}

export default function AdminHome() {
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-serif text-4xl">Dashboard</h1>
        <div className="flex gap-3">
          <ButtonLink href="/admin/bookings">Bookings</ButtonLink>
          <ButtonLink href="/admin/trips/new" variant="outline">Create a trip</ButtonLink>
        </div>
      </div>
      <Suspense fallback={<div className="mt-8 h-40" aria-busy />}>
        <Summary />
      </Suspense>
    </>
  );
}
