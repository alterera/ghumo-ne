import { Suspense } from "react";
import Link from "next/link";
import { getAdminBookings } from "@/lib/admin";
import { bookingStatusLabel } from "@/lib/bookings";
import { formatDate, formatPrice } from "@/lib/format";
import { inputClass } from "@/components/ui/Field";

export const metadata = { title: "Bookings" };

const STATUSES = ["PENDING", "CONFIRMED", "COMPLETED", "CANCELLED", "EXPIRED"] as const;

async function BookingsTable({ searchParams }: { searchParams: PageProps<"/admin/bookings">["searchParams"] }) {
  const sp = await searchParams;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  const status = one(sp.status);
  const search = one(sp.q);
  const page = Number(one(sp.page) ?? 1) || 1;
  const { data, meta } = await getAdminBookings({ status, search, page });

  const link = (patch: Record<string, string | undefined>) => {
    const qs = new URLSearchParams();
    const merged = { status, q: search, ...patch };
    for (const [k, v] of Object.entries(merged)) if (v) qs.set(k, v);
    return `/admin/bookings${qs.size ? `?${qs}` : ""}`;
  };

  return (
    <>
      <div className="mt-6 flex flex-wrap items-center gap-2">
        <Link href={link({ status: undefined, page: undefined })} className={`rounded-full border px-3 py-1 text-sm ${!status ? "border-forest bg-forest text-paper" : "border-line"}`}>All</Link>
        {STATUSES.map((s) => (
          <Link key={s} href={link({ status: s, page: undefined })} className={`rounded-full border px-3 py-1 text-sm ${status === s ? "border-forest bg-forest text-paper" : "border-line"}`}>
            {bookingStatusLabel[s]}
          </Link>
        ))}
        <form action="/admin/bookings" className="ml-auto flex gap-2">
          {status && <input type="hidden" name="status" value={status} />}
          <input name="q" defaultValue={search} placeholder="Ref, phone or name" aria-label="Search bookings" className={`${inputClass} h-10 py-2`} />
        </form>
      </div>

      <div className="mt-6 overflow-x-auto">
        <table className="w-full min-w-[820px] text-left text-sm">
          <thead className="border-b border-line text-xs uppercase tracking-[0.15em] text-stone">
            <tr>
              <th className="py-3 pr-4">Ref</th>
              <th className="py-3 pr-4">Customer</th>
              <th className="py-3 pr-4">Trip</th>
              <th className="py-3 pr-4">Departure</th>
              <th className="py-3 pr-4">Pax</th>
              <th className="py-3 pr-4">Total / paid</th>
              <th className="py-3 pr-4">Status</th>
              <th className="py-3 pr-4">Source</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {data.map((b) => (
              <tr key={b.id}>
                <td className="py-3 pr-4"><Link href={`/admin/bookings/${b.id}`} className="font-medium underline underline-offset-4">{b.reference}</Link></td>
                <td className="py-3 pr-4">{b.contactName}<span className="block text-xs text-stone">+{b.contactPhone}</span></td>
                <td className="py-3 pr-4">{b.trip.title}</td>
                <td className="py-3 pr-4">{formatDate(b.departure.startDate)}</td>
                <td className="py-3 pr-4">{b.travellersCount}</td>
                <td className="py-3 pr-4">{formatPrice(b.totalAmountPaise / 100)}<span className="block text-xs text-stone">{formatPrice(b.amountPaidPaise / 100)} paid</span></td>
                <td className="py-3 pr-4">{bookingStatusLabel[b.status]}</td>
                <td className="py-3 pr-4 text-xs">{b.source.toLowerCase()}{b.utm.campaign ? ` · ${b.utm.campaign}` : ""}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {data.length === 0 && <p className="py-10 text-center text-stone">No bookings found.</p>}
      </div>

      {meta.totalPages > 1 && (
        <nav aria-label="Pages" className="mt-6 flex items-center gap-4 text-sm">
          {page > 1 && <Link href={link({ page: String(page - 1) })} className="underline">← Previous</Link>}
          <span className="text-stone">Page {meta.page} of {meta.totalPages} · {meta.total} bookings</span>
          {page < meta.totalPages && <Link href={link({ page: String(page + 1) })} className="underline">Next →</Link>}
        </nav>
      )}
    </>
  );
}

export default function AdminBookings(props: PageProps<"/admin/bookings">) {
  return (
    <>
      <h1 className="font-serif text-4xl">Bookings</h1>
      <Suspense fallback={<div className="mt-8 h-60" aria-busy />}>
        <BookingsTable searchParams={props.searchParams} />
      </Suspense>
    </>
  );
}
