import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BookingActions } from "@/components/admin/BookingActions";
import { getAdminBooking } from "@/lib/admin";
import { ApiError } from "@/lib/api/client";
import { bookingStatusLabel } from "@/lib/bookings";
import { formatDate, formatPrice } from "@/lib/format";
import { whatsappLink } from "@/lib/whatsapp";

export const metadata = { title: "Booking" };

async function Booking({ params }: { params: PageProps<"/admin/bookings/[id]">["params"] }) {
  const { id } = await params;
  const b = await getAdminBooking(id).catch((err) => {
    if (err instanceof ApiError && (err.status === 404 || err.status === 400)) notFound();
    throw err;
  });

  const rows: [string, React.ReactNode][] = [
    ["Status", bookingStatusLabel[b.status]],
    ["Trip", <Link key="t" href={`/trips/${b.trip.slug}`} className="underline">{b.trip.title}</Link>],
    ["Departure", `${formatDate(b.departure.startDate)} → ${formatDate(b.departure.endDate)}`],
    ["Travellers", b.travellersCount],
    ["Price", `${formatPrice(b.unitPricePaise / 100)} × ${b.travellersCount} = ${formatPrice(b.totalAmountPaise / 100)}`],
    ["Paid", `${formatPrice(b.amountPaidPaise / 100)} (balance ${formatPrice(b.balancePaise / 100)})`],
    ["Customer", `${b.contactName} · +${b.contactPhone}${b.contactEmail ? ` · ${b.contactEmail}` : ""}`],
    ["Source", `${b.source.toLowerCase()}${b.utm.source ? ` · ${b.utm.source}/${b.utm.medium ?? "-"}/${b.utm.campaign ?? "-"}` : ""}`],
    ["Booked at", new Date(b.createdAt).toLocaleString("en-IN")],
    ...(b.holdExpiresAt ? [["Hold expires", new Date(b.holdExpiresAt).toLocaleString("en-IN")] as [string, string]] : []),
    ...(b.customerNotes ? [["Customer notes", b.customerNotes] as [string, string]] : []),
    ...(b.cancellationReason ? [["Cancellation reason", b.cancellationReason] as [string, string]] : []),
  ];

  return (
    <div className="max-w-3xl">
      <p className="text-sm"><Link href="/admin/bookings" className="underline">← All bookings</Link></p>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-serif text-4xl">{b.reference}</h1>
        <a
          href={whatsappLink(`Hi ${b.contactName.split(" ")[0]}, this is Ghumo Northeast about your booking ${b.reference} (${b.trip.title}, ${formatDate(b.departure.startDate)}).`).replace(/wa\.me\/\d+/, `wa.me/${b.contactPhone}`)}
          target="_blank"
          rel="noopener noreferrer"
          className="rounded-full bg-[#1f7a4d] px-5 py-2 text-sm font-medium text-white hover:bg-[#186a40]"
        >
          Message on WhatsApp
        </a>
      </div>

      <dl className="mt-6 divide-y divide-line border-y border-line text-sm">
        {rows.map(([k, v]) => (
          <div key={k} className="grid gap-2 py-3 sm:grid-cols-[180px_1fr]">
            <dt className="text-stone">{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>

      {b.payments.length > 0 && (
        <>
          <h2 className="mt-10 font-serif text-2xl">Payments</h2>
          <ul className="mt-3 divide-y divide-line border-y border-line text-sm">
            {b.payments.map((p) => (
              <li key={p.id} className="flex flex-wrap justify-between gap-3 py-3">
                <span>{formatPrice(p.amountPaise / 100)} · {p.method?.replace("_", " ").toLowerCase()}{p.reference ? ` · ${p.reference}` : ""}</span>
                <span className="text-stone">{p.paidAt ? new Date(p.paidAt).toLocaleString("en-IN") : ""}</span>
              </li>
            ))}
          </ul>
        </>
      )}

      <BookingActions booking={{ id: b.id, status: b.status, balancePaise: b.balancePaise, internalNotes: b.internalNotes ?? "" }} />
    </div>
  );
}

export default function AdminBookingPage(props: PageProps<"/admin/bookings/[id]">) {
  return (
    <Suspense fallback={<div className="h-96" aria-busy />}>
      <Booking params={props.params} />
    </Suspense>
  );
}
