import Link from "next/link";
import { getTrips } from "@/lib/trips";
import { ButtonLink } from "@/components/ui/Button";

export default async function AdminHome() {
  const trips = await getTrips();
  const seats = trips.flatMap((t) => t.departures).reduce((n, d) => n + d.seatsLeft, 0);
  const stats = [
    ["Trips", trips.length],
    ["Departures", trips.reduce((n, t) => n + t.departures.length, 0)],
    ["Seats open", seats],
  ];
  return (
    <>
      <h1 className="font-serif text-4xl">Dashboard</h1>
      <p className="mt-2 text-stone">Demo admin. Changes are not saved until the backend is connected.</p>
      <dl className="mt-8 grid gap-4 sm:grid-cols-3">
        {stats.map(([k, v]) => (
          <div key={k} className="rounded-sm border border-line bg-paper-2 p-5">
            <dt className="text-xs uppercase tracking-[0.2em] text-stone">{k}</dt>
            <dd className="mt-1 font-serif text-4xl">{v}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-8 flex gap-3">
        <ButtonLink href="/admin/trips/new">Create a trip</ButtonLink>
        <Link href="/admin/trips" className="inline-flex items-center px-4 text-sm underline">Manage trips</Link>
      </div>
    </>
  );
}
