import Link from "next/link";
import { getTrips } from "@/lib/trips";
import { ButtonLink } from "@/components/ui/Button";
import { formatDuration, formatPrice } from "@/lib/format";

export const metadata = { title: "Trips" };

export default async function AdminTrips() {
  const trips = await getTrips();
  return (
    <>
      <div className="flex items-center justify-between">
        <h1 className="font-serif text-4xl">Trips</h1>
        <ButtonLink href="/admin/trips/new">New trip</ButtonLink>
      </div>
      <div className="mt-8 overflow-x-auto">
        <table className="w-full min-w-[560px] text-left text-sm">
          <thead className="border-b border-line text-xs uppercase tracking-[0.15em] text-stone">
            <tr>
              <th className="py-3 pr-4">Title</th>
              <th className="py-3 pr-4">Length</th>
              <th className="py-3 pr-4">Price</th>
              <th className="py-3 pr-4">Departures</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {trips.map((t) => (
              <tr key={t.slug}>
                <td className="py-4 pr-4">
                  <Link href={`/trips/${t.slug}`} className="font-medium hover:text-ochre-dark">{t.title}</Link>
                </td>
                <td className="py-4 pr-4">{formatDuration(t.days, t.nights)}</td>
                <td className="py-4 pr-4">{formatPrice(t.price)}</td>
                <td className="py-4 pr-4">{t.departures.length}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
